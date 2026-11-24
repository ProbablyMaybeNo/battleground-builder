import { runSettlementsCase, type SettlementsBatchInput } from './settlementsBatch';
import type { SettlementsVariant } from './settlementsBattle';

self.onmessage = ({ data }: MessageEvent<SettlementsBatchInput>) => {
  try {
    const variants:SettlementsVariant[]=data.compareOffhand&&data.fixture==='dual-swords'?['baseline','full-offhand-atk']:['baseline'];
    let index = 0;
    for (const seed of data.seeds) for (const swapped of [false,true]) for (const first of [0,1]) {
      for (const variant of variants) {
        const {result,battle} = runSettlementsCase(data,seed,swapped,first,variant);
        self.postMessage({type:'case',result,...(index++ < variants.length ? {sample:battle} : {})});
      }
    }
    self.postMessage({type:'done'});
  } catch (error) { self.postMessage({type:'error',message:(error as Error).message}); }
};
