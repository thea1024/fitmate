import {isPhotoType, matchesImage, maxPhotoBytes, parseVisionText} from '@/lib/food-photo';
export const runtime='nodejs';
export const dynamic='force-dynamic';

function config(){
  const base=process.env.FITMATE_VISION_BASE_URL?.trim();
  const model=process.env.FITMATE_VISION_MODEL?.trim();
  const key=process.env.FITMATE_VISION_API_KEY?.trim();
  if(!base||!model)return;
  try {
    const url=new URL(base);
    const loopback=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    if((url.protocol!=='https:'&&!(loopback&&url.protocol==='http:'))||(!loopback&&!key)||url.username||url.password||url.search||url.hash)return;
    url.pathname=url.pathname.replace(/\/+$/,'')+'/chat/completions';
    return {url,model,key};
  }catch{return;}
}
export function GET(){
  return Response.json({enabled:!!config()},{headers:{'Cache-Control':'no-store'}});
}
const fail=(error:string,status:number)=>Response.json({error},{status});
async function imageBytes(request:Request){
  const reader=request.body?.getReader();
  if(!reader)return Buffer.alloc(0);
  const chunks:Uint8Array[]=[];
  let size=0;
  try{
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>maxPhotoBytes){void reader.cancel().catch(()=>{});return undefined;}
      chunks.push(value);
    }
    return Buffer.concat(chunks,size);
  }finally{reader.releaseLock();}
}
let active=0;
export async function POST(request:Request){
  const service=config();
  if(!service)return fail('未配置视觉服务，请手动填写。',503);
  const origin=request.headers.get('origin');
  //if(origin&&origin!==new URL(request.url).origin)return fail('请求来源与小屋地址不一致。',403);
  const type=request.headers.get('content-type');
  if(!isPhotoType(type))return fail('请选择 JPG、PNG 或 WebP 图片。',415);
  if(Number(request.headers.get('content-length'))>maxPhotoBytes)return fail('图片不能超过 5 MB。',413);
  if(active>=2)return fail('糯米正在识别其他照片，请稍后再试。',429);
  active++;
  try {
    const bytes=await imageBytes(request);
    if(!bytes)return fail('图片不能超过 5 MB。',413);
    if(!matchesImage(bytes,type))return fail('图片内容与格式不符。',415);
    const response=await fetch(service.url,{
      method:'POST',redirect:'error',
      headers:{'Content-Type':'application/json',...(service.key?{Authorization:'Bearer '+service.key}:{})},
      signal:AbortSignal.any([request.signal,AbortSignal.timeout(40000)]),
      body:JSON.stringify({
        model:service.model,
        max_tokens:450,
        messages:[{role:'user',content:[
          {type: 'text', text: '你是一个专业的营养师。请识别图片中的所有食物。请严格按照以下 JSON 数组格式返回，不要输出任何多余的文字和 Markdown 标记：[\n  { "name": "食物1", "estimatedWeight": 200, "kcal": 350, "nutrition": { "protein": 10, "carbs": 50, "fat": 5 } },\n  { "name": "食物2", "estimatedWeight": 100, "kcal": 150, "nutrition": { "protein": 5, "carbs": 20, "fat": 2 } }\n]\n如果图片里只有一种食物，也请返回只包含一个对象的数组。'},
          {type:'image_url',image_url:{url:`data:${type};base64,${bytes.toString('base64')}`}},
        ]}],
      }),
    });
    if(!response.ok)return fail('视觉服务暂时不可用，请重试或手动记录。',502);
    const json=await response.json();
    const result=parseVisionText(json?.choices?.[0]?.message?.content);
    if(!result)return fail('没有得到可靠的菜名与热量草稿，请手动记录。',422);
    return Response.json(result);
  }catch(e){
    if(e instanceof Error&&e.name==='TimeoutError')return fail('识别超时，请重试或手动记录。',504);
    return fail('未能完成识别，请重试或手动记录。',502);
  }finally{active--;}
}
