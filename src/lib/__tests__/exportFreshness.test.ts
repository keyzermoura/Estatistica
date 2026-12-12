import { describe,it,expect } from 'vitest';
import { assertExportFresh } from '../exportFreshness';
const fields = ["validation","analyses","audit","versions","measurements","parameters","design","method","uncertainty"] as const;
const snapshot = {validation:{version:1},analyses:[],audit:[],versions:[],measurements:[],parameters:[],design:{},method:{},uncertainty:[],report:{id:1}};
describe('A2 export snapshot freshness',()=>{
 it('accepts matching snapshot',()=>expect(()=>assertExportFresh(snapshot,snapshot,snapshot.report)).not.toThrow());
 it.each(fields)('rejects changed %s',field=>expect(()=>assertExportFresh({...snapshot,[field]:{changed:true}},snapshot,snapshot.report)).toThrow('Dados alterados'));
 it('rejects changed report',()=>expect(()=>assertExportFresh({...snapshot,report:{id:2}},snapshot,snapshot.report)).toThrow());
 it('rejects missing snapshot',()=>expect(()=>assertExportFresh(null,snapshot,snapshot.report)).toThrow());
});
