import test from 'node:test';
import assert from 'node:assert/strict';
import {GET,POST} from '../app/api/food/route';
import {maxPhotoBytes,parseVisionText,photoError} from '../lib/food-photo';

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV2kAAAAASUVORK5CYII=','base64');
const request=(type='image/png',bytes:Uint8Array=png,origin='http://127.0.0.1:3000')=>new Request('http://127.0.0.1:3000/api/food',{method:'POST',headers:{'content-type':type,origin},body:new Uint8Array(bytes)});
test('validates upload size, allowed formats, and parses only credible structured responses',()=>{
  assert.ok(photoError('image/svg+xml',20));
  assert.ok(photoError('image/png',maxPhotoBytes+1));
  assert.equal(photoError('image/png',png.length),undefined);
  assert.deepEqual(parseVisionText('```json\n{"name":"西红柿","kcal":58.4,"nutrition":{"protein":3.14,"fat":-1}}\n```'),[{name:'西红柿',kcal:58,nutrition:{protein:3.1}}]);
  assert.equal(parseVisionText('{"name":"苹果","kcal":"70"}'),undefined);
  assert.equal(parseVisionText('null'),undefined);
});
test('manual mode never calls an upstream; configured route validates inputs and passes the actual bytes',async t=>{
  const names=['FITMATE_VISION_BASE_URL','FITMATE_VISION_MODEL','FITMATE_VISION_API_KEY'] as const;
  const old=names.map(n=>process.env[n]);
  t.after(()=>names.forEach((n,i)=>{const val=old[i];if(val===undefined)delete process.env[n];else process.env[n]=val;}));
  names.forEach(n=>delete process.env[n]);
  let count=0, good=true;
  t.mock.method(globalThis,'fetch',async (url:URL,init:RequestInit)=>{
    count++;
    assert.equal(String(url),'http://127.0.0.1:11434/v1/chat/completions');
    const body=JSON.parse(String(init.body));
    assert.equal(body.model,'test-only-model');
    assert.equal(body.messages[0].content[1].image_url.url,'data:image/png;base64,'+png.toString('base64'));
    return good?Response.json({choices:[{message:{content:'[{"name":"测试餐","kcal":500,"estimatedWeight":180},{"name":"汤","kcal":60}]'}}]}):Response.json({}, {status:500});
  });
  assert.equal((await GET().json()).enabled,false);
  assert.equal((await POST(request())).status,503);
  process.env.FITMATE_VISION_BASE_URL='https://vision.example/v1';
  process.env.FITMATE_VISION_MODEL='test-only-model';
  assert.equal((await GET().json()).enabled,false);
  process.env.FITMATE_VISION_BASE_URL='http://127.0.0.1:11434/v1/';
  assert.deepEqual(await GET().json(),{enabled:true});
  assert.equal((await POST(request('image/gif'))).status,415);
  assert.equal((await POST(request('image/png',new Uint8Array([1,2,3])))).status,415);
  assert.equal((await POST(request('image/png',new Uint8Array(maxPhotoBytes+1)))).status,413);
  assert.equal((await POST(request('image/png',png,'https://example.com'))).status,403);
  assert.equal(count,0);
  assert.deepEqual(await (await POST(request())).json(),[{name:'测试餐',kcal:500,estimatedWeight:180},{name:'汤',kcal:60}]);
  good=false;
  assert.equal((await POST(request())).status,502);
  assert.equal(count,2);
});
