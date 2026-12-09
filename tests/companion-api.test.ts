import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {GET,POST} from '../app/api/companions/route';
import {companionStore} from '../lib/server/companions';

test('companion HTTP boundary checks demo mode, identity, origins, and request size',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'fitmate-api-'));
  process.env.FITMATE_COMPANION_DB=join(dir,'test.sqlite');
  const post=(body:unknown,token?:string,origin='http://localhost:3000')=>POST(new Request('http://localhost:3000/api/companions',{
    method:'POST',headers:{'Content-Type':'application/json',origin,...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body),
  }));
  try{
    process.env.FITMATE_DEMO_MODE='false';
    assert.deepEqual(await (await GET(new Request('http://localhost:3000/api/companions?status=1'))).json(),{enabled:false});
    assert.equal((await post({action:'login',userId:'amu'})).status,404);
    process.env.FITMATE_DEMO_MODE='true';
    await t.test('rejects missing identity and cross-site writes',async()=>{
      assert.equal((await GET(new Request('http://localhost:3000/api/companions'))).status,401);
      assert.equal((await post({action:'login',userId:'amu'},undefined,'https://unrelated.example')).status,403);
    });
    const response=await post({action:'login',userId:'xiaohe'});const login=await response.json();
    await t.test('uses bearer identity, never a user id supplied in the body',async()=>{
      const result=await post({action:'save',userId:'amu',revision:login.me.revision,save:{...login.me.save,pet:{type:'bunny',name:'本人记录'}}},login.token);
      assert.equal(result.status,200);assert.equal((await result.json()).me.id,'xiaohe');
      assert.equal(companionStore().me('amu').save.pet?.name,'蜜桃');
    });
    await t.test('limits request size and rejects malformed writes',async()=>{
      assert.equal((await post({action:'save',padding:'a'.repeat(520_000)},login.token)).status,413);
      assert.equal((await post({action:'sharing',sharing:{food:'true',exercise:false}},login.token)).status,400);
      assert.equal((await post({action:'remove',friendId:'amu'},login.token)).status,403);
    });
    await t.test('never caches private responses',async()=>{
      const r=await GET(new Request('http://localhost:3000/api/companions',{headers:{Authorization:`Bearer ${login.token}`}}));
      assert.equal(r.headers.get('Cache-Control'),'no-store');assert.equal(r.status,200);
    });
  }finally{companionStore().close();rmSync(dir,{recursive:true,force:true});delete process.env.FITMATE_COMPANION_DB;delete process.env.FITMATE_DEMO_MODE;}
});
