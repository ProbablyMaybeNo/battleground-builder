"""Small request bridge to the vendored generic core. No Settlements adapter is imported."""
import sys,json,hashlib,random,math
from collections import Counter
from pathlib import Path
from dataclasses import asdict
sys.path.insert(0,str(Path(__file__).parent/'vendor'))
from sim_core.resolution import resolve,_spec
from sim_core.scene import Scene
from sim_core.events import make_event
from sim_core.experiments import run_experiment
from advanced_resolution import resolve_advanced,distribution as advanced_distribution

class ManualRolls:
    """Deterministic draw source shared by attacker, effects, and defender."""
    def __init__(self, rolls):
        if not isinstance(rolls, list) or len(rolls) > 1000:
            raise ValueError('manualRolls must be an array with at most 1000 rolls')
        self.rolls, self.index = rolls, 0
    def _next(self, valid):
        if self.index >= len(self.rolls): raise ValueError(f'manualRolls has too few rolls ({self.index} consumed)')
        value, index = self.rolls[self.index], self.index
        self.index += 1
        if isinstance(value, bool) or not isinstance(value, (int,float)) or not math.isfinite(value):
            raise ValueError(f'manualRolls[{index}] must be a finite number')
        if not valid(value): raise ValueError(f'manualRolls[{index}] is outside the requested die faces')
        return value
    def randint(self, low, high): return self._next(lambda value: value == int(value) and low <= value <= high)
    def choice(self, values):
        allowed = list(values)
        return self._next(lambda value: value in allowed)
    def choices(self, values, weights=None, k=1):
        if k != 1: raise ValueError('manualRolls supports one die draw at a time')
        return [self.choice(values)]
    def finish(self):
        if self.index != len(self.rolls): raise ValueError(f'manualRolls has extra rolls ({len(self.rolls)-self.index} unused)')

def canonical(value):
    return json.dumps(value,sort_keys=True,separators=(',',':'),allow_nan=False)

def advanced_hash():
    """Hash the opt-in engine together with the frozen legacy numeric source."""
    root=Path(__file__).parent
    return hashlib.sha256((root/'advanced_resolution.py').read_bytes()+(root/'vendor/sim_core/resolution.py').read_bytes()).hexdigest()
def validate_input(value):
    if not isinstance(value,dict) or value.get('schema')!='nexus.simulation_input' or type(value.get('version')) is not int or value['version']!=1:
        raise ValueError('Unsupported board snapshot.')
    b=value.get('board')
    if not isinstance(b,dict) or b.get('version')!=1:
        raise ValueError('A saved editor board is required.')
    scene=Scene.from_dict(value.get('scene'))
    if b.get('width')!=scene.dimensions['width'] or b.get('depth')!=scene.dimensions['depth']:
        raise ValueError('Board and scene dimensions disagree.')
    ids=[]
    for name in ('structures','elements','markers'):
        items=b.get(name)
        if not isinstance(items,list):raise ValueError('Invalid board collection.')
        ids += [i['id'] for i in items]
    entities=scene.terrain+scene.units+scene.spawn_zones+scene.objectives
    if len(ids)!=len(set(ids)) or set(ids)!={e['id'] for e in entities}:
        raise ValueError('The snapshot must preserve every editor entity.')
    originals={e['id']:e for name in ('structures','elements','markers') for e in b[name]}
    if any(e['metadata'].get('source')!=originals[e['id']] for e in entities):
        raise ValueError('The snapshot changed an editor entity.')
    return b,scene

def handle(operation,body):
    if not isinstance(body,dict):raise ValueError('A request object is required.')
    board,scene=validate_input(body.get('input'))
    counts={k:len(board[k]) for k in ('structures','elements','markers')}
    digest=hashlib.sha256(canonical(board).encode()).hexdigest()
    if operation=='validate-board':
        return {'valid':True,'board_hash':digest,'counts':counts,'scope':'Board snapshot accepted: every editor entity is present and unmodified.'}
    if operation=='experiment':
        config=body.get('config')
        if isinstance(config,dict) and config.get('trials',10000)>10000:raise ValueError('The foundation harness allows at most 10000 trials.')
        return {'board_hash':digest,'result':run_experiment(config)}
    if operation=='distribution':
        spec=body.get('spec')
        if not isinstance(spec,dict):
            raise ValueError('spec must be an object')
        is_advanced='advanced' in spec
        engine_hash=advanced_hash() if is_advanced else hashlib.sha256((Path(__file__).parent/'vendor/sim_core/resolution.py').read_bytes()).hexdigest()
        if body.get('expectedEngineHash',engine_hash)!=engine_hash:
            raise ValueError('This saved test uses a different engine version. Its recorded result remains available.')
        seed=body.get('seed')
        trials=body.get('trials')
        if is_advanced:
            result=advanced_distribution(spec,seed,trials,sandbox_state=body.get('sandboxState'),elapsed_ticks=body.get('elapsedTicks',0))
        else:
            if type(seed) is not int or not 0<=seed<=2**31-1:
                raise ValueError('Seed must be a whole number from 0 to 2147483647.')
            if type(trials) is not int or not 1<=trials<=2000:
                raise ValueError('trials must be an integer from 1 to 2000')
            _spec(spec)
            histogram=Counter(); successes=0; total=0.0
            for offset in range(trials):
                legacy=resolve(spec,rng=random.Random(seed+offset))
                successes += int(legacy.success); total += legacy.score; histogram[str(legacy.score)] += 1
            result={'trials':trials,'successes':successes,'criticalCount':0,'meanScore':total/trials,
                    'histogram':dict(sorted(histogram.items())),'successRate':successes/trials}
        return {'enginehash':engine_hash,'engineHash':engine_hash,'board_hash':digest,**result}
    if operation!='check':raise ValueError('Unknown simulation operation.')
    seed=body.get('seed')
    if type(seed) is not int or not 0<=seed<=2**31-1:raise ValueError('Seed must be a whole number from 0 to 2147483647.')
    spec=body.get('spec')
    manual=body.get('manualRolls')
    if 'manualRolls' in body and manual is None:
        raise ValueError('manualRolls must be an array with at most 1000 rolls')
    manual_rng=ManualRolls(manual) if manual is not None else None
    if isinstance(spec,dict) and 'advanced' in spec:
        # Verify a saved advanced run before consuming random state or doing any work.
        engine_hash=advanced_hash()
        if body.get('expectedEngineHash',engine_hash)!=engine_hash:
            raise ValueError('This saved test uses a different engine version. Its recorded result remains available.')
        elapsed=body.get('elapsedTicks',0)
        result=resolve_advanced(spec,rng=manual_rng or random.Random(seed),sandbox_state=body.get('sandboxState'),elapsed_ticks=elapsed)
        if manual_rng:
            manual_rng.finish(); result['audit']['manualRolls']=list(manual)
        event=make_event(1,0,'check','check.resolved',None,{'result':result})
        return {'schema':'nexus.check_run','version':1,'engine':{'name':'advanced-python-resolution','version':'1','source_hash':engine_hash},
          'seed':seed,'initial_state':{'score':0,'successes':0},
          'commands':[{'type':'resolve_check','spec':spec,'sandboxState':body.get('sandboxState',{'actor':{},'target':{}}),'elapsedTicks':elapsed}],
          'events':[event],'final_state':{'score':result['score'],'successes':int(result['success'])},
          'result':result,'board_hash':digest,'board_counts':counts,**({'manual':list(manual)} if manual is not None else {})}
    # Verify a saved legacy run before validating the spec or consuming any rolls.
    core_hash=hashlib.sha256((Path(__file__).parent/'vendor/sim_core/resolution.py').read_bytes()).hexdigest()
    if body.get('expectedEngineHash',core_hash)!=core_hash:raise ValueError('This saved test uses a different engine version. Its recorded result remains available.')
    _spec(spec)
    result=asdict(resolve(spec,rng=manual_rng or random.Random(seed)))
    if manual_rng:
        manual_rng.finish(); result['audit']['manualRolls']=list(manual)
    event=make_event(1,0,'check','check.resolved',None,{'result':result})
    return {'schema':'nexus.check_run','version':1,'engine':{'name':'generic-python-resolution','version':'1','source_hash':core_hash},
      'seed':seed,'initial_state':{'score':0,'successes':0},'commands':[{'type':'resolve_check','spec':spec}],
      'events':[event],'final_state':{'score':result['score'],'successes':int(result['success'])},
      'result':result,'board_hash':digest,'board_counts':counts,**({'manual':list(manual)} if manual is not None else {})}

if __name__=='__main__':
    try:
        request=json.loads(sys.stdin.read(6_000_001))
        print(canonical({'ok':True,'data':handle(request['operation'],request['body'])}))
    except (ValueError,KeyError,TypeError,OverflowError) as exc:
        print(json.dumps({'ok':False,'error':str(exc)}))
