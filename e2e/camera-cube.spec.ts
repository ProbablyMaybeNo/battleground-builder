import {test,expect} from '@playwright/test';

test('orientation cube exposes labelled views and keeps navigation controls available',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  const cube=page.getByRole('region',{name:'3D board workspace'}).getByLabel('Orientation views');
  await expect(cube).toBeVisible();
  for(const label of ['Top','Bottom','Front','Back','Left','Right','NW','NE','SW','SE']){
    await expect(cube.getByRole('button',{name:`View ${label}`,exact:true})).toBeVisible();
  }
  await cube.getByRole('button',{name:'View Front',exact:true}).click();
  await expect(page.getByText('FRONT',{exact:true})).toBeVisible();
  await cube.getByRole('button',{name:'View Bottom',exact:true}).click();
  await expect(page.getByText('BOTTOM',{exact:true})).toBeVisible();
  await cube.getByRole('button',{name:'Home isometric view',exact:true}).click();
  await expect(page.getByText('ISO',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'View Top',exact:true})).toHaveAttribute('aria-pressed','false');
  expect(errors).toEqual([]);
});
