'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,Copy,Heart,Link2,LockKeyhole,RefreshCw,ShieldCheck,Utensils,Footprints,X,UserPlus,LogOut} from 'lucide-react';
import {demoPeople,type DemoId,type FriendDay,type Invite,type Sharing} from '@/lib/companions';
import {pets} from '@/lib/pets';
import {levelFor} from '@/lib/domain';
import {useCompanions} from './companion-context';

function useDialog(open:boolean){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=ref.current;if(!el)return;if(open&&!el.open)el.showModal();else if(!open&&el.open)el.close();},[open]);
  useEffect(()=>{const el=ref.current;return ()=>el?.close();},[]);
  return ref;
}
const errorText=(error:unknown)=>error instanceof Error?error.message:'暂时没有成功，请再试一次。';

export function DemoSwitcher(){
  const c=useCompanions();const [notice,setNotice]=useState('');
  if(!c.enabled&&!c.loading)return null;
  async function select(id:DemoId|'personal'){
    setNotice('');try{await c.select(id);}catch(error){setNotice(errorText(error));}
  }
  return <section className="demo-switcher" aria-label="演示用户切换">
    <div className="demo-switcher-label"><span className="demo-tag">双人体验</span><span>{c.state?'以下为虚构演示记录':'个人记录与演示数据分开保存'}</span></div>
    <div className="demo-users">
      <button type="button" disabled={c.loading||c.syncing} aria-pressed={!c.state} onClick={()=>void select('personal')}>我的本地记录</button>
      {demoPeople.map(user=><button type="button" disabled={c.loading||c.syncing} key={user.id} aria-pressed={c.state?.me.id===user.id} onClick={()=>void select(user.id)}><span aria-hidden="true">{user.icon}</span> {user.name}</button>)}
    </div>
    {c.state&&<span className={`sync-label${c.error?' failed':''}`} role="status">{c.loading?'切换中…':c.syncing?'正在保存…':c.error?'连接待恢复':'已同步至演示小屋'}</span>}
    {(notice||c.error)&&<div className="companion-error" role="alert">{notice||c.error}<button type="button" onClick={()=>void c.retry().catch(error=>setNotice(errorText(error)))}><RefreshCw size={12}/>重试</button></div>}
  </section>;
}

export function InviteDialog({open,onClose}:{open:boolean;onClose:()=>void}){
  const c=useCompanions(),ref=useDialog(open);
  const [invite,setInvite]=useState<Invite>();
  const [code,setCode]=useState('');
  const [sharing,setSharing]=useState<Sharing>({food:true,exercise:true});
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
  const [copied,setCopied]=useState(false);
  async function run(action:()=>Promise<void>){setBusy(true);setError('');setNotice('');try{await action();}catch(caught){setError(errorText(caught));}finally{setBusy(false);}}
  async function copy(){
    if(!invite)return;
    try{await navigator.clipboard.writeText(invite.code);setCopied(true);setNotice('邀请码已复制。切换到另一位演示用户后粘贴加入。');}
    catch{setNotice('请选择下方邀请码手动复制。');}
  }
  return <dialog ref={ref} className="companion-dialog" onClose={onClose} aria-labelledby="companion-invite-title">
    <div className="companion-dialog-heading"><div><span className="eyebrow">A LITTLE COMPANY</span><h2 id="companion-invite-title">邀请一位生活搭子</h2></div><button className="icon-button" aria-label="关闭邀请" onClick={onClose}><X size={19}/></button></div>
    <p className="companion-muted">让它们住在一起，也让记录多一点陪伴。你正在使用<strong> {c.state?.me.name} </strong>的演示账号。</p>
    <div className="share-consent"><div><ShieldCheck size={17}/><strong>我愿意与好友分享</strong></div>
      <label><input type="checkbox" checked={sharing.food} onChange={e=>setSharing({...sharing,food:e.target.checked})}/>当天饮食名称与估算热量</label>
      <label><input type="checkbox" checked={sharing.exercise} onChange={e=>setSharing({...sharing,exercise:e.target.checked})}/>当天运动项目与时长</label>
      <small>生成或接受邀请时生效。体重、身体资料和历史记录不共享；之后可随时关闭。</small>
    </div>
    <section className="invite-section"><h3>1. 生成我的邀请码</h3>
      {invite?<><label className="field">一次性邀请码<input className="invite-code" aria-label="我的邀请码" value={invite.code} readOnly onFocus={e=>e.target.select()}/></label>
        <small className="companion-muted">有效至 {new Date(invite.expiresAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · 仅可使用一次</small>
        <div className="companion-actions"><button className="secondary" type="button" onClick={()=>void copy()}>{copied?<Check size={15}/>:<Copy size={15}/>} {copied?'已复制':'复制邀请码'}</button>
          <button className="text-action" disabled={busy} type="button" onClick={()=>void run(async()=>{await c.revoke();setInvite(undefined);setNotice('邀请码已撤销。');})}>撤销邀请</button></div></>
        :<button className="primary" type="button" disabled={busy} onClick={()=>void run(async()=>{setInvite(await c.invite(sharing));setCopied(false);})}><Link2 size={16}/>生成邀请码</button>}
    </section>
    <form className="invite-section" onSubmit={e=>{e.preventDefault();void run(async()=>{await c.join(code,sharing);setCode('');setNotice('已成为好友！关闭弹窗，点击小屋里的好友宠物查看今天。');});}}>
      <h3>2. 或输入朋友的邀请码</h3><label className="field">朋友的邀请码<input aria-label="朋友的邀请码" value={code} maxLength={24} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="输入 12 位邀请码" autoComplete="off" spellCheck={false}/></label>
      <button className="secondary" type="submit" disabled={busy||!code.trim()}><UserPlus size={15}/>接受邀请并加入</button>
    </form>
    {busy&&<p className="companion-muted" role="status">正在处理…</p>}
    {notice&&<p className="companion-success" role="status">{notice}</p>}
    {error&&<p className="companion-error" role="alert">{error}</p>}
  </dialog>;
}

export function FriendDayDialog({friend,onClose}:{friend?:FriendDay;onClose:()=>void}){
  const c=useCompanions(),ref=useDialog(!!friend);
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState(false);
  const info=pets.find(p=>p.id===friend?.pet.type);
  async function action(run:()=>Promise<void>){setBusy(true);setError('');try{await run();}catch(caught){setError(errorText(caught));}finally{setBusy(false);}}
  if(!friend)return null;
  return <dialog ref={ref} className="companion-dialog friend-day-dialog" onClose={()=>{setConfirm(false);setError('');onClose();}} aria-labelledby="friend-day-title">
    <div className="companion-dialog-heading"><div className="friend-day-profile"><span className="friend-emoji" aria-hidden="true">{info?.icon}</span><div><span className="eyebrow">TODAY WITH MY MATE</span><h2 id="friend-day-title">{friend?.name}的今天</h2><p>{friend?.pet.name} · Lv. {levelFor(friend?.xp??0).level}</p></div></div><button className="icon-button" aria-label="关闭好友记录" onClick={onClose}><X size={19}/></button></div>
    <p className="friend-day-date">{friend?.day} · 北京时间 <span>演示数据</span></p>
    <div className="friend-totals">
      <div><Utensils size={17}/><strong>{friend?.sharing.food?friend.foods.reduce((n,f)=>n+f.kcal,0):'—'}</strong><small>{friend?.sharing.food?'已记录饮食 / kcal':'饮食未共享'}</small></div>
      <div><Footprints size={17}/><strong>{friend?.sharing.exercise?friend.exercises.reduce((n,e)=>n+e.minutes,0):'—'}</strong><small>{friend?.sharing.exercise?'已记录活动 / 分钟':'运动未共享'}</small></div>
    </div>
    <section className="friend-records"><h3><Utensils size={16}/>今天吃了什么</h3>
      {!friend?.sharing.food?<p className="private-record"><LockKeyhole size={16}/>好友暂未分享饮食记录</p>:friend.foods.length?<ul>{friend.foods.map(food=><li key={food.id}><span><strong>{food.name}</strong><small>{food.meal}{food.estimated?' · 热量为估算':''}</small></span><b>{food.kcal} <small>kcal</small></b></li>)}</ul>:<p className="companion-muted">今天还没有饮食记录，晚点再来看看吧。</p>}
    </section>
    <section className="friend-records"><h3><Footprints size={16}/>今天如何活动</h3>
      {!friend?.sharing.exercise?<p className="private-record"><LockKeyhole size={16}/>好友暂未分享运动记录</p>:friend.exercises.length?<ul>{friend.exercises.map(exercise=><li key={exercise.id}><span><strong>{exercise.activity}</strong><small>{exercise.activity==='休息日'?'休息也是照顾自己':exercise.sets?`${exercise.sets} 组${exercise.reps?` × ${exercise.reps} 次`:''}`:'按自己的节奏动一动'}</small></span><b>{exercise.activity==='休息日'?'休息':`${exercise.minutes} 分钟`}</b></li>)}</ul>:<p className="companion-muted">今天还没有活动记录，休息日也很好。</p>}
    </section>
    <p className="companion-muted">记录不代表全天摄入或消耗，不比较谁吃得更少。给认真照顾自己的搭子一点鼓励吧。</p>
    <button className="primary cheer-button" type="button" disabled={busy||friend?.cheered} onClick={()=>void action(async()=>{if(friend)await c.cheer(friend.id);})}><Heart size={16} fill={friend?.cheered?'currentColor':'none'}/>{friend?.cheered?'今天已送出鼓励':'送一颗鼓励爱心'}</button>
    <div className="friend-day-footer"><button className="text-action" type="button" disabled={busy} onClick={()=>void action(c.refresh)}><RefreshCw size={13}/>刷新记录</button>
      {!confirm?<button className="text-action" type="button" onClick={()=>setConfirm(true)}>解除好友</button>:<div className="remove-confirm"><span>双方将停止共享</span><button className="text-action" disabled={busy} onClick={()=>void action(async()=>{if(friend)await c.remove(friend.id);setConfirm(false);onClose();})}><LogOut size={13}/>确认解除</button><button className="text-action" onClick={()=>setConfirm(false)}>取消</button></div>}
    </div>
    {error&&<p className="companion-error" role="alert">{error}</p>}
  </dialog>;
}
