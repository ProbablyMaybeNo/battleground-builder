import {test,expect} from '@playwright/test';
import {emptyBoard,makeStructure} from '../src/domain/model';

test('buildings retain a roof while ruins are open-topped and identified in the inspector',async({page})=>{
 const board=emptyBoard(32,24);
 const building=makeStructure(board,'building',{x:3,y:4,w:8,d:8});building.name='Roofed building';building.floors=2;building.height=6;
 const ruins=makeStructure(board,'ruins',{x:17,y:4,w:8,d:8});ruins.name='Open ruins';
 board.structures.push(building,ruins);
 await page.goto('/');
 await page.getByRole('button',{name:'Toggle Canvas panel'}).click();
 await page.getByLabel('Import board file').setInputFiles({name:'roofs.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(board))});
 await page.getByRole('button',{name:'Toggle Structures panel'}).click();
 await page.getByRole('button',{name:/On board/}).click();
 await page.getByRole('button',{name:/Open ruins/}).click();
 await expect(page.getByText('Open-topped ruins have no roof.')).toBeVisible();
 await page.getByRole('button',{name:/Roofed building/}).click();
 await expect(page.getByText(/Roof at 6″ above its base/)).toBeVisible();
 await page.getByRole('button',{name:'Close Structures'}).click();
 await page.getByRole('button',{name:'Close Structure'}).click();
 await page.screenshot({path:'test-results/roofed-building-open-ruins.png'});
});
