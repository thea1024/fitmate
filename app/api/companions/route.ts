import {CompanionError,companionStore,demoEnabled} from '@/lib/server/companions';
import {wrongOrigin} from '@/lib/server/ai';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});

function fail(error:unknown){
  return error instanceof CompanionError?json({error:error.message},error.status):json({error:'好友小屋暂时不可用，请稍后重试。'},500);
}
function user(request:Request){
  const auth=request.headers.get('authorization');
  return companionStore().authenticate(auth?.startsWith('Bearer ')?auth.slice(7):null);
}
async function body(request:Request):Promise<Record<string,unknown>>{
  if(!request.headers.get('content-type')?.startsWith('application/json'))throw new CompanionError(415,'请使用 JSON 请求。');
  const reader=request.body?.getReader();
  if(!reader)throw new CompanionError(400,'请求内容为空。');
  let length=0;const chunks:Uint8Array[]=[];
  while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;
    if(length>512_000){await reader.cancel();throw new CompanionError(413,'记录过大，请减少内容后重试。');}chunks.push(value);}
  try{const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(value&&typeof value==='object'&&!Array.isArray(value))return value;
  }catch{}
  throw new CompanionError(400,'请求内容格式不正确。');
}
export async function GET(request:Request){
  if(!demoEnabled())return json({enabled:false});
  if(new URL(request.url).searchParams.has('status'))return json({enabled:true});
  try{return json(companionStore().state(user(request)));}catch(error){return fail(error);}
}
export async function POST(request:Request){
  if(!demoEnabled())return json({error:'演示用户未启用。'},404);
  if(wrongOrigin(request))return json({error:'不接受跨站请求。'},403);
  try{
    const input=await body(request), store=companionStore();
    if(input.action==='login')return json(store.login(input.userId));
    const id=user(request);
    switch(input.action){
      case 'save':return json({me:store.save(id,input.save,input.revision)});
      case 'invite':return json({invite:store.createInvite(id,input.sharing),...store.state(id)});
      case 'revoke':store.revokeInvite(id);return json(store.state(id));
      case 'join':return json(store.acceptInvite(id,input.code,input.sharing));
      case 'sharing':store.setSharing(id,input.sharing);return json(store.state(id));
      case 'remove':return json(store.removeFriend(id,input.friendId));
      case 'cheer':store.cheer(id,input.friendId);return json(store.state(id));
      default:return json({error:'不支持的操作。'},400);
    }
  }catch(error){return fail(error);}
}
