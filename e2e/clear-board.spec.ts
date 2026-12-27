import {test,expect} from '@playwright/test';
import {sampleBoard} from '../src/domain/model';
test('clear board preserves settings and supports undo, redo and reload',async({page:p})=>{
 const b=sampleBoard();b.name='Clear test';b.width=48;b.grid.snap=false;b.appearance='slate';
 await p.addInitScript(board=>{if(!sessionStorage.getItem('nexus.board.draft.v1'))sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(board));},b);
 const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));
 await p.goto('/');await p.keyboard.press('Control+a');
 await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();await p.getByRole('button',{name:'Clear board',exact:true}).click();
 const empty={...b,structures:[],elements:[],markers:[]};expect(await data()).toEqual(empty);await expect(p.locator('.inspector')).toHaveCount(0);await expect(p.getByRole('button',{name:'Clear board',exact:true})).toBeDisabled();
 await p.getByRole('button',{name:'Undo',exact:true}).click();expect(await data()).toEqual(b);
 await p.getByRole('button',{name:'Redo',exact:true}).click();expect(await data()).toEqual(empty);
 await p.screenshot({path:'verification/clear-board.png'});await p.reload();expect(await data()).toEqual(empty);
});
