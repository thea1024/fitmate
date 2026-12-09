import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {CompanionStore,CompanionError} from '../lib/server/companions';
import {companionDay} from '../lib/companions';
const at=Date.parse('2026-12-09T10:00:00+08:00');
const sharing={food:true,exercise:true};
function setup(){let now=at;const store=new CompanionStore(':memory:',()=>now);return {store,advance:(ms:number)=>{now+=ms;}};}
function connect(store:CompanionStore){const invite=store.createInvite('xiaohe',sharing);store.acceptInvite('amu',invite.code,sharing);return invite;}
const status=(expected:number)=>(error:unknown)=>error instanceof CompanionError&&error.status===expected;

test('two demo sessions map to separate identities and fabricated tokens are denied',t=>{
  const {store}=setup();t.after(()=>store.close());
  const a=store.login('xiaohe'),b=store.login('amu');
  assert.equal(store.authenticate(a.token),'xiaohe');assert.equal(store.authenticate(b.token),'amu');
  assert.notEqual(a.token,b.token);assert.throws(()=>store.authenticate('amu'),status(401));
  assert.throws(()=>store.login('administrator'),status(400));
  assert.notDeepEqual(a.me.save.foods,b.me.save.foods);
});
test('joining requires a valid non-self invitation; arbitrary text cannot create a friend',t=>{
  const {store}=setup();t.after(()=>store.close());
  assert.throws(()=>store.friendDay('xiaohe','amu'),status(403));
  assert.throws(()=>store.acceptInvite('amu','anything',sharing),status(400));
  const invite=store.createInvite('xiaohe',sharing);
  assert.throws(()=>store.acceptInvite('xiaohe',invite.code,sharing),status(400));
  assert.equal(store.state('amu').friends.length,0);
  store.acceptInvite('amu',invite.code.toLowerCase(),sharing);
  assert.equal(store.state('xiaohe').friends[0].id,'amu');
  assert.equal(store.state('amu').friends[0].id,'xiaohe');
  assert.throws(()=>store.acceptInvite('amu',invite.code,sharing),status(410));
});
test('invites expire, rotate, and can be revoked without modifying friendships',t=>{
  const {store,advance}=setup();t.after(()=>store.close());
  const old=store.createInvite('xiaohe',sharing);const replacement=store.createInvite('xiaohe',sharing);
  assert.throws(()=>store.acceptInvite('amu',old.code,sharing),status(410));
  store.revokeInvite('xiaohe');assert.throws(()=>store.acceptInvite('amu',replacement.code,sharing),status(410));
  const next=store.createInvite('xiaohe',sharing);advance(24*3600_000);
  assert.throws(()=>store.acceptInvite('amu',next.code,sharing),status(410));
});
test('friend records are read-only projections for today; they never merge into my records or XP',t=>{
  const {store}=setup();t.after(()=>store.close());
  const before=store.me('xiaohe');connect(store);
  assert.deepEqual(store.me('xiaohe').save,before.save);
  const amu=store.me('amu');
  store.save('amu',{...amu.save,foods:[...amu.save.foods,{id:'new',day:companionDay(at),at,name:'苹果',meal:'加餐',kcal:90}],userProfile:{height:165,weights:[{date:'2026-12-09',weight:55}]}},amu.revision);
  const friend=store.friendDay('xiaohe','amu');
  assert.equal(friend.foods.length,3);assert.ok(friend.foods.every(f=>f.day==='2026-12-09'));
  assert.equal(friend.foods.some(f=>f.name==='昨日示例晚餐'),false);
  assert.equal('userProfile' in friend,false);assert.equal(store.me('amu').save.userProfile,undefined);
  assert.deepEqual(store.me('xiaohe').save,before.save);
});
test('privacy is enforced on server responses and distinguishes hidden from an empty day',t=>{
  const {store}=setup();t.after(()=>store.close());connect(store);
  store.setSharing('amu',{food:false,exercise:true});
  let view=store.friendDay('xiaohe','amu');assert.equal(view.sharing.food,false);assert.deepEqual(view.foods,[]);assert.equal(view.exercises.length,1);
  store.setSharing('amu',{food:true,exercise:false});
  const me=store.me('amu');store.save('amu',{...me.save,foods:[]},me.revision);
  view=store.friendDay('xiaohe','amu');assert.equal(view.sharing.food,true);assert.deepEqual(view.foods,[]);assert.deepEqual(view.exercises,[]);
});
test('removing a friend is reciprocal and revokes previous access and pending invitations',t=>{
  const {store}=setup();t.after(()=>store.close());connect(store);
  const invite=store.createInvite('xiaohe',sharing);const before=store.me('amu').save;
  store.removeFriend('amu','xiaohe');
  assert.equal(store.state('amu').friends.length,0);assert.equal(store.state('xiaohe').friends.length,0);
  assert.throws(()=>store.friendDay('xiaohe','amu'),status(403));assert.throws(()=>store.acceptInvite('amu',invite.code,sharing),status(410));
  assert.deepEqual(store.me('amu').save,before);
});
test('optimistic revisions prevent stale windows from silently overwriting records',t=>{
  const {store}=setup();t.after(()=>store.close());
  const me=store.me('amu');store.save('amu',{...me.save,pet:{type:'pig',name:'新名字'}},me.revision);
  assert.throws(()=>store.save('amu',me.save,me.revision),status(409));
  assert.equal(store.me('amu').save.pet?.name,'新名字');
  assert.throws(()=>store.save('amu',{...me.save,foods:[{bad:true}]},2),status(400));
});
test('encouragement is one per friend per day and never awards experience',t=>{
  const {store,advance}=setup();t.after(()=>store.close());connect(store);
  const before=store.me('xiaohe').save.awards;
  store.cheer('xiaohe','amu');store.cheer('xiaohe','amu');
  assert.equal(store.friendDay('xiaohe','amu').cheersReceived,1);
  assert.equal(store.friendDay('xiaohe','amu').cheered,true);
  assert.deepEqual(store.me('xiaohe').save.awards,before);
  advance(24*3600_000);assert.equal(store.friendDay('xiaohe','amu').cheered,false);
});
test('shared today uses Beijing midnight, not the server timezone',t=>{
  const {store,advance}=setup();t.after(()=>store.close());connect(store);
  assert.equal(companionDay(Date.parse('2026-12-09T15:59:59Z')),'2026-12-09');
  assert.equal(companionDay(Date.parse('2026-12-09T16:00:00Z')),'2026-12-10');
  advance(14*3600_000);assert.deepEqual(store.friendDay('xiaohe','amu').foods,[]);
});
test('bad invitation attempts are limited and resume after the window',t=>{
  const {store,advance}=setup();t.after(()=>store.close());
  for(let i=0;i<12;i++)assert.throws(()=>store.acceptInvite('amu','FFFFFFFFFFFF',sharing),status(410));
  assert.throws(()=>store.acceptInvite('amu','FFFFFFFFFFFF',sharing),status(429));advance(60_001);
  const invite=store.createInvite('xiaohe',sharing);store.acceptInvite('amu',invite.code,sharing);
  assert.equal(store.state('amu').friends.length,1);
});
test('database restart preserves relationships, changes, and invitation/session hashes',()=>{
  const dir=mkdtempSync(join(tmpdir(),'fitmate-companions-'));let store=new CompanionStore(join(dir,'test.sqlite'),()=>at);
  try{
    const login=store.login('amu');connect(store);
    const me=store.me('amu');store.save('amu',{...me.save,pet:{type:'pig',name:'持久化名字'}},me.revision);
    assert.equal(JSON.stringify(store.db.prepare('SELECT * FROM companion_sessions').all()).includes(login.token),false);
    store.close();store=new CompanionStore(join(dir,'test.sqlite'),()=>at+1000);
    assert.equal(store.authenticate(login.token),'amu');assert.equal(store.state('amu').friends.length,1);
    assert.equal(store.me('amu').save.pet?.name,'持久化名字');
  }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
