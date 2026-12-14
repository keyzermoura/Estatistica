import { describe,it,expect } from 'vitest';
import { downloadReportHtml } from '../export';
describe('A2 HTML export guard',()=>{
 it('rejects absent preview rather than reporting success',()=>{
  expect(()=>downloadReportHtml({} as Parameters<typeof downloadReportHtml>[0],{} as Parameters<typeof downloadReportHtml>[1],null)).toThrow('Visualização do relatório indisponível');
 });
});
