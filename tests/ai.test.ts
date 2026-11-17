import test from 'node:test';
import assert from 'node:assert/strict';
import {GET as planStatus, POST as plan} from '../app/api/plan/route';
import {POST as nutrition} from '../app/api/nutrition/route';
import {POST as chat} from '../app/api/chat/route';
import {GET as equipmentStatus, POST as equipment} from '../app/api/equipment/route';

const origin = 'http://127.0.0.1:3000';
const post = (path: string, body: unknown) => new Request(origin + path, {
  method:'POST',
  headers:{'Content-Type':'application/json',origin},
  body:JSON.stringify(body),
});
const screenshot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV2kAAAAASUVORK5CYII=';

test('plan and nutrition share server configuration and diagnose missing or rejected credentials', async t => {
  const names = ['FITMATE_VISION_BASE_URL', 'FITMATE_VISION_MODEL', 'FITMATE_VISION_API_KEY'] as const;
  const original = names.map(name => process.env[name]);
  t.after(() => names.forEach((name, i) => {
    if (original[i] === undefined) delete process.env[name];
    else process.env[name] = original[i];
  }));
  process.env.FITMATE_VISION_BASE_URL = 'https://open.bigmodel.cn/api/paas/v4/';
  process.env.FITMATE_VISION_MODEL = 'glm-4.6v-flash';
  delete process.env.FITMATE_VISION_API_KEY;
  const request = t.mock.method(globalThis,'fetch',async (url:URL, init:RequestInit) => {
    const payload = JSON.parse(String(init.body));
    assert.equal(String(url),'https://open.bigmodel.cn/api/paas/v4/chat/completions');
    assert.equal(new Headers(init.headers).get('Authorization'),'Bearer local-test-key');
    assert.equal(payload.model,'glm-4.6v-flash');
    assert.equal(payload.thinking.type,'disabled');
    const message = payload.messages.at(-1);
    if (Array.isArray(message.content)) {
      assert.equal(message.content[1].image_url.url, screenshot.split(',')[1]);
      if (message.content[0].text.includes('器械')) {
        assert.match(message.content[0].text,/chest_6=坐姿推胸机/);
        return Response.json({choices:[{message:{content:'{"name":" 坐姿推胸器 ","exerciseIds":["chest_6","invalid","chest_6"]}'}}]});
      }
      return Response.json({choices:[{message:{content:'周一晚上：散步'}}]});
    }
    if (message.content.includes('鸡蛋')) return Response.json({choices:[{message:{content:'0'}}]});
    if (message.content.includes('定位测试')) {
      assert.match(message.content,/纬度 31\.23，经度 121\.47/);
      assert.doesNotMatch(message.content,/31\.234567|121\.473579/);
      return Response.json({choices:[{message:{content:'搜索豆腐套餐'}}]});
    }
    return Response.json({error:{message:'mock upstream credential error'}}, {status:401});
  });

  assert.deepEqual(await planStatus().json(), {
    enabled:false,
    error:'本机缺少 API Key。请填写 .env.local 中的 FITMATE_VISION_API_KEY，再重启 FitMate。',
  });
  assert.equal((await plan(post('/api/plan',{need:'周一练习'}))).status,503);
  const normalized = new Request('http://localhost:3000/api/plan', {
    method:'POST', headers:{host:'127.0.0.1:3000',origin}, body:'{}',
  });
  assert.equal((await plan(normalized)).status,503);
  const foreign = new Request(origin + '/api/plan', {
    method:'POST', headers:{host:'127.0.0.1:3000',origin:'https://another.example'}, body:'{}',
  });
  assert.equal((await plan(foreign)).status,403);
  assert.equal((await nutrition(post('/api/nutrition',{name:'鸡蛋',weight:100}))).status,503);
  assert.equal((await equipmentStatus().json()).enabled,false);
  assert.equal((await equipment(post('/api/equipment',{image:screenshot}))).status,503);
  assert.equal(request.mock.callCount(),0);

  process.env.FITMATE_VISION_API_KEY = ' local-test-key ';
  assert.deepEqual(await planStatus().json(),{enabled:true});
  assert.deepEqual(await equipmentStatus().json(),{enabled:true});
  assert.equal((await equipment(post('/api/equipment',{image:'https://example.test/image.png'}))).status,400);
  assert.deepEqual(await (await equipment(post('/api/equipment',{image:screenshot}))).json(),{name:'坐姿推胸器',exerciseIds:['chest_6']});
  assert.equal((await plan(post('/api/plan',{need:'周一练习',image:'https://example.test/image.png'}))).status,400);
  assert.deepEqual(await (await plan(post('/api/plan',{need:'周一练习',image:screenshot}))).json(),{plan:'周一晚上：散步'});
  assert.deepEqual(await (await nutrition(post('/api/nutrition',{name:'鸡蛋',weight:100}))).json(),{kcal:0});
  const result = await plan(post('/api/plan',{need:'周一练习'}));
  assert.equal(result.status,502);
  assert.match((await result.json()).error,/鉴权失败/);
  assert.deepEqual(await (await chat(post('/api/chat',{
    message:'定位测试', location:{latitude:31.234567,longitude:121.473579},
  }))).json(),{reply:'搜索豆腐套餐'});
});
