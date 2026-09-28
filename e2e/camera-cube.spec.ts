import {test,expect} from '@playwright/test';

test('orientation cube supports face snapping, keyboard orbit and Home',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  const cube=page.getByRole('group',{name:'Orientation cube',exact:true});
  await expect(cube).toBeVisible();
  await expect(cube.getByRole('application')).toBeVisible();
  await cube.getByLabel('View Front',{exact:true}).click();
  await expect(page.getByLabel('Board readouts').getByText('FRONT',{exact:true})).toBeVisible();
  for(let i=0;i<4;i++)await cube.getByRole('application').press('ArrowUp');
  await cube.getByLabel('View Bottom',{exact:true}).click();
  await expect(page.getByLabel('Board readouts').getByText('BOTTOM',{exact:true})).toBeVisible();
  await cube.getByRole('button',{name:'Home isometric view',exact:true}).click();
  await expect(page.getByText('ISO',{exact:true})).toBeVisible();
  await cube.getByRole('application').press('ArrowLeft');
  await expect(page.getByText('CUSTOM',{exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});
