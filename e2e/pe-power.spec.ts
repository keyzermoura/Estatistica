import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const root = 'docs/auditoria/VM_PE09_';

test('PE-09 v13 · painel offline reproduz os cenários e respeita a largura móvel', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(pathToFileURL(root+'EXPLORER_v13.html').href);
  for (const [mode,name] of ['POWER','FIXED'].entries()) {
    const [header,...records] = (await readFile(root+name+'_v13.csv','utf8')).trim().split(/\r?\n/);
    const fields = header.split(',');
    const data = records.map(line=>line.split(','));
    await page.getByLabel('Distribuição das leituras').selectOption(String(mode));
    for (const b of [0,.01,.1,.5]) {
      await page.getByLabel('Variância verdadeira entre grupos').selectOption(String(b));
      await expect(page.getByRole('heading',{level:2})).toHaveText(b?'Potência estatística':'Erro de tipo I');
      const selected = data.filter(row=>Number(row[fields.indexOf('truth')])===b);
      expect(selected).toHaveLength(mode?12:24);
      const contents = await page.getByRole('cell').allTextContents();
      expect(contents).toHaveLength(selected.length);
      selected.forEach((row,i)=>{
        expect(contents[i]).toContain(row[fields.indexOf('reject')]+' rejeições · '+row[fields.indexOf('failed')]+' falha(s)');
      });
    }
  }
  await page.setViewportSize({width:375,height:780});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
