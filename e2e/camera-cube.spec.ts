import {test,expect} from '@playwright/test';

test('orientation cube exposes labelled keyboard views and keeps navigation controls available',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  const cube=page.getByRole('group',{name:'Orientation cube',exact:true});
  await expect(cube).toBeVisible();
  await expect(cube.getByRole('application')).toBeVisible();
  await cube.getByLabel('Choose camera view').click();
  for(const label of ['Top','Bottom','Front','Back','Left','Right','Top Front','Bottom Back Left']){
    await expect(cube.getByRole('button',{name:`View ${label}`,exact:true})).toBeVisible();
  }
  await cube.getByRole('button',{name:'View Front',exact:true}).press('Enter');
  await expect(page.getByLabel('Board readouts').getByText('FRONT',{exact:true})).toBeVisible();
  await cube.getByRole('button',{name:'View Bottom',exact:true}).click();
  await expect(page.getByLabel('Board readouts').getByText('BOTTOM',{exact:true})).toBeVisible();
  await cube.getByRole('button',{name:'Home isometric view',exact:true}).click();
  await expect(page.getByText('ISO',{exact:true})).toBeVisible();
  await cube.getByLabel('Choose camera view').click();
  await cube.getByRole('application').press('ArrowLeft');
  await expect(page.getByText('CUSTOM',{exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});
