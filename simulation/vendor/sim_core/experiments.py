"""Game-independent check pipelines and trusted local extension points.

Web requests select registered implementations; they never execute uploaded code.
Each phase runs only when all preceding phases pass. Games may register a rules
adapter separately from their resolution function.
"""
from collections import Counter
from dataclasses import asdict
import copy
import math
import random
from typing import Protocol
from . import resolution as R

class Resolver(Protocol):
    def __call__(self, spec: dict, *, rng: random.Random) -> R.ResolutionResult: ...

_RESOLVERS={'builtin': (R.resolve, R._spec)}
_ADAPTERS={}

def register_resolver(name, resolve, validate):
    if not isinstance(name,str) or not name or name in _RESOLVERS or not callable(resolve) or not callable(validate):
        raise ValueError('Resolver requires an unused name, a resolver and a validator')
    _RESOLVERS[name]=(resolve,validate)

def register_adapter(name, run):
    if not isinstance(name,str) or not name or name in _ADAPTERS or not callable(run):
        raise ValueError('Adapter requires an unused name and callable')
    _ADAPTERS[name]=run

def run_adapter(name, settings):
    if name not in _ADAPTERS:raise ValueError('Unknown game adapter')
    return _ADAPTERS[name](copy.deepcopy(settings))

def capabilities():
    return dict(schema='wargame.capabilities',version=1,resolvers=list(_RESOLVERS),adapters=list(_ADAPTERS),
                presets={name:R.preset(name) for name in ('d20','d10','2d6','percentile_roll_under','d6pool','advantage')},
                limits=dict(trials=100000,phases=8),
                note='Dice/check experiments are game independent. Full board battles currently use the Settlements adapter.')

def validate_experiment(config):
    if not isinstance(config,dict) or set(config)-{'schema','version','trials','seed','phases'}:raise ValueError('Invalid experiment fields')
    if config.get('schema','wargame.check_experiment')!='wargame.check_experiment' or type(config.get('version',1)) is not int or config.get('version',1)!=1:raise ValueError('Unsupported experiment version')
    trials=config.get('trials',10000);seed=config.get('seed',1)
    if type(trials) is not int or not 1<=trials<=100000:raise ValueError('Trials must be 1..100000')
    if type(seed) is not int or not 0<=seed<=2**63-1:raise ValueError('Seed must be an integer from 0 to 2^63-1')
    phases=config.get('phases')
    if not isinstance(phases,list) or not 1<=len(phases)<=8:raise ValueError('Provide 1..8 sequential checks')
    names=set()
    for phase in phases:
        if not isinstance(phase,dict) or set(phase)-{'name','resolver','spec'}:raise ValueError('Invalid check fields')
        name=phase.get('name')
        if not isinstance(name,str) or not name.strip() or len(name)>80 or name in names:raise ValueError('Check names must be unique, nonempty and at most 80 characters')
        names.add(name)
        resolver=phase.get('resolver','builtin')
        if not isinstance(resolver,str) or resolver not in _RESOLVERS:raise ValueError('Unknown resolver')
        _RESOLVERS[resolver][1](phase.get('spec'))
    return trials,seed,phases

def run_experiment(config):
    trials,seed,phases=validate_experiment(config)
    rng=random.Random(seed)
    counters=[dict(attempts=0,successes=0,total_score=0.,histogram=Counter()) for _ in phases]
    completed=0;samples=[]
    for trial in range(trials):
        trace=[];passed=True
        for phase,counter in zip(phases,counters):
            result=_RESOLVERS[phase.get('resolver','builtin')][0](phase['spec'],rng=rng)
            if not isinstance(result,R.ResolutionResult) or type(result.success) is not bool or not math.isfinite(result.score):raise ValueError('Resolver returned an invalid result')
            counter['attempts']+=1;counter['successes']+=result.success
            counter['total_score']+=result.score;counter['histogram'][str(result.score)]+=1
            if trial<8:trace.append(dict(name=phase['name'],**asdict(result)))
            if not result.success:passed=False;break
        completed+=passed
        if trial<8:samples.append(dict(trial=trial+1,completed=passed,checks=trace))
    summaries=[]
    for phase,c in zip(phases,counters):
        n=c['attempts'];p=c['successes']/n if n else None
        # Wilson interval avoids reporting certainty for all-pass or all-fail samples.
        interval=None
        if n:
            z=1.96;den=1+z*z/n;mid=(p+z*z/(2*n))/den
            half=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den
            interval=[max(0,mid-half),min(1,mid+half)]
        summaries.append(dict(name=phase['name'],attempts=n,successes=c['successes'],probability=p,
                              mean_score=c['total_score']/n if n else None,interval_95=interval,
                              histogram=dict(sorted(c['histogram'].items(),key=lambda item:float(item[0])))))
    return dict(schema='wargame.check_results',version=1,config=copy.deepcopy(config),seed=seed,trials=trials,
                completed=completed,completion_probability=completed/trials,phases=summaries,samples=samples,
                limitations=['Monte Carlo estimates, not exact probabilities. Later checks are conditional on earlier success.',
                             'This experiment resolves checks; it does not model movement, tactics or a full game.'])

register_adapter('check_pipeline',run_experiment)
