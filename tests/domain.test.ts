import test from 'node:test';
import assert from 'node:assert/strict';
import {award, canWear, dayKey, fresh, progress, putExercise, putFood, restore, type Mutation} from '../lib/domain';

const day='2026-11-11', tomorrow='2026-11-12';
const stamp=(id:string,at=1000,d=day)=>({id,day:d,at});
const meal={name:' 番茄鸡蛋面 ',meal:'午餐' as const,kcal:450};
const run={activity:'跑步' as const,minutes:20};
function success(r:Mutation){
  if('error' in r)assert.fail(r.error);
  return r;
}
test('a first meal, activity and interaction reach level 2; no reward can be farmed today',()=>{
  const first=success(putFood(fresh(),meal,stamp('f')));
  const care=award(first.save,'care',day,1200);
  assert.equal(award(care.save,'care',day,1250).gained,0);
  const move=success(putExercise(care.save,run,stamp('e',1500)));
  assert.equal(move.leveled,true);
  assert.deepEqual(progress(move.save),{level:2,current:0,max:60,total:40});
  assert.equal(canWear(move.save,'bow'),true);
  assert.equal(canWear(move.save,'lilac'),false);
  const repeat=success(putFood(move.save,meal,stamp('g',4500)));
  assert.equal(repeat.gained,0);
  assert.equal(repeat.save.foods.length,2);
  assert.equal(award(repeat.save,'food',tomorrow,86400000).gained,15);
});
test('edits and deletion do not create new awards or change original timestamps',()=>{
  const first=success(putFood(fresh(),meal,stamp('f')));
  const edit=success(putFood(first.save,{...meal,kcal:575},stamp('other',2000,tomorrow),'f'));
  assert.equal(edit.gained,0);
  assert.deepEqual({...edit.save.foods[0],nutrition:null}, {...stamp('f'),name:'番茄鸡蛋面',meal:'午餐',kcal:575,estimated:false,nutrition:null});
  const afterDelete={...edit.save,foods:[]};
  assert.equal(progress(afterDelete).total,15);
  assert.equal(success(putFood(afterDelete,meal,stamp('again',3000))).gained,0);
  const firstRun=success(putExercise(afterDelete,run,stamp('run')));
  const editRun=success(putExercise(firstRun.save,{...run,minutes:30},stamp('other',2000,tomorrow),'run'));
  assert.equal(editRun.gained,0);
  assert.equal(editRun.save.exercises[0].day,day);
  assert.equal(editRun.save.exercises[0].minutes,30);
});
test('rest is valid at zero minutes and shares the activity reward without a penalty',()=>{
  const rest=success(putExercise(fresh(),{activity:'休息日',minutes:0},stamp('r')));
  assert.equal(rest.gained,10);
  assert.equal(rest.save.sleeping,true);
  assert.ok('error' in putExercise(rest.save,{activity:'休息日',minutes:0},stamp('r2',20000)));
  const move=success(putExercise(rest.save,run,stamp('e',1500)));
  assert.equal(move.gained,0);
  assert.equal(move.save.sleeping,false);
  assert.equal(progress(move.save).total,10);
});
test('invalid values, missing edits and immediate duplicate submissions are rejected',()=>{
  assert.ok('error' in putFood(fresh(),{...meal,kcal:Number.NaN},stamp('a')));
  assert.ok('error' in putFood(fresh(),{...meal,name:'  '},stamp('a')));
  assert.ok('error' in putFood(fresh(),meal,stamp('a'),'missing'));
  const first=success(putFood(fresh(),meal,stamp('a')));
  assert.ok('error' in putFood(first.save,meal,stamp('b',1100)));
  assert.ok('error' in putExercise(fresh(),{...run,minutes:0},stamp('a')));
  assert.equal(dayKey(new Date(2026,10,11,23,59)),day);
});
test('storage restore salvages valid entries and ignores corrupt and locked state',()=>{
  const first=success(putFood(fresh(),meal,stamp('a')));
  const clean=restore(JSON.parse(JSON.stringify(first.save)));
  assert.equal(clean.repaired,false);
  const corrupted=restore({...first.save,foods:[first.save.foods[0],null,{...first.save.foods[0],id:'new',day:'2026-02-30'}],awards:[...first.save.awards,...first.save.awards,{kind:'rest',day,at:2000},{kind:'exercise',day,at:2001}],outfit:'lilac'});
  assert.equal(corrupted.repaired,true);
  assert.equal(corrupted.save.foods.length,1);
  assert.equal(progress(corrupted.save).total,25);
  assert.equal(corrupted.save.outfit,'none');
  assert.deepEqual(restore({version:2}).save,fresh());
});
