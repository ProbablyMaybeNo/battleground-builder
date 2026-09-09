import unittest,json,hashlib
from pathlib import Path
from bridge import handle,canonical
from sim_core.events import read_journal
from sim_core.experiments import run_experiment

ROOT=Path(__file__).parent
class ContractTests(unittest.TestCase):
 def test_frozen_sources(self):
  manifest=json.loads((ROOT/'vendor/SOURCE.json').read_text())
  for name,digest in manifest['sha256'].items():
   self.assertEqual(hashlib.sha256((ROOT/'vendor/sim_core'/name).read_bytes()).hexdigest(),digest)
 def test_existing_replay_contract(self):
  info=json.loads((ROOT/'fixtures/provenance.json').read_text());path=ROOT/'fixtures/legacy-events.jsonl'
  self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),info['sha256'])
  first,cursor=read_journal(path,info['game_id'],limit=7)
  tail,last=read_journal(path,info['game_id'],cursor=cursor)
  all_events,_=read_journal(path,info['game_id'])
  self.assertEqual(first+tail,all_events);self.assertEqual(last,len(all_events));self.assertGreater(last,7)
 def test_sequential_experiment(self):
  spec={'dice':{'mode':'sum','count':1,'sides':6},'target':{'op':'>=','value':1}}
  config={'trials':100,'seed':42,'phases':[{'name':'First','spec':spec},{'name':'Second','spec':spec}]}
  a=run_experiment(config);self.assertEqual(canonical(a),canonical(run_experiment(json.loads(canonical(config)))))
  self.assertEqual(a['completed'],100);self.assertEqual(a['phases'][1]['attempts'],100)
  config['phases'][0]['spec']={**spec,'target':{'op':'>','value':6}}
  b=run_experiment(config);self.assertEqual(b['completed'],0);self.assertEqual(b['phases'][1]['attempts'],0)
 def test_invalid_request(self):
  with self.assertRaisesRegex(ValueError,'request object'):handle('check',[])

if __name__=='__main__':unittest.main()
