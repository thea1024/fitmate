'use client';
import {useState} from 'react';
import {Users,UserPlus,ShieldCheck,ArrowUpRight,RefreshCw} from 'lucide-react';
import {pets} from '@/lib/pets';
import type {DemoId,Sharing} from '@/lib/companions';
import {useCompanions} from './companion-context';
import {FriendDayDialog,InviteDialog} from './companion-ui';

export function FamilyShare(){
  const c=useCompanions();
  const [invite,setInvite]=useState(false),[selected,setSelected]=useState<DemoId>();
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [pendingSharing,setPendingSharing]=useState<Sharing>();
  async function sharing(key:'food'|'exercise',checked:boolean){
    if(!c.state)return;setBusy(true);setError('');
    const next={...c.state.me.sharing,[key]:checked};setPendingSharing(next);
    try{await c.sharing(next);}catch(e){setError(e instanceof Error?e.message:'设置未保存，请重试。');}finally{setBusy(false);setPendingSharing(undefined);}
  }
  if(!c.enabled)return <section className="card companion-panel"><h2><Users size={19}/>好友小屋</h2><p>好友体验暂未开启，个人小屋和本地记录仍可正常使用。</p></section>;
  if(!c.state)return <section className="card companion-panel companion-onboarding"><div className="companion-empty-emoji" aria-hidden="true">🐰 <span>♡</span> 🐷</div><h2>和搭子一起，把记录变成陪伴</h2><p>选择顶部的小禾或阿沐，体验邀请入屋、当天记录共享与互相鼓励。两个账号都是虚构示例，与你的个人记录分开保存。</p><button className="primary" disabled={c.loading} onClick={()=>void c.select('xiaohe').catch(()=>{})}>以小禾身份体验<ArrowUpRight size={16}/></button></section>;
  return <section className="card companion-panel">
    <div className="companion-panel-heading"><div><span className="eyebrow">BETTER TOGETHER</span><h2>好友小屋 <span className="count-pill">{c.state.friends.length} 位搭子</span></h2><p>点击好友宠物或下方卡片，看见彼此今天的小小努力。</p></div><button className="primary" onClick={()=>setInvite(true)}><UserPlus size={16}/>邀请 / 加入</button></div>
    {c.state.friends.length?<div className="companion-friend-list">{c.state.friends.map(friend=><button className="companion-friend-card" key={friend.id} onClick={()=>setSelected(friend.id)} aria-label={`查看${friend.name}今天的记录`}>
      <span className="friend-emoji" aria-hidden="true">{pets.find(p=>p.id===friend.pet.type)?.icon}</span><div><strong>{friend.name}<small> · {friend.pet.name}</small></strong><p>{friend.sharing.food?`${friend.foods.length} 条饮食`:'饮食未共享'}<span> · </span>{friend.sharing.exercise?`${friend.exercises.length} 条活动`:'运动未共享'}</p></div><ArrowUpRight size={19}/>
    </button>)}</div>:<div className="companion-empty"><Users size={24}/><div><strong>给小屋邀请第一位搭子</strong><p>先生成邀请码，再切换到另一位演示用户，粘贴邀请码加入。两边的小屋都会出现好友宠物。</p></div></div>}
    <div className="companion-sharing"><div><ShieldCheck size={17}/><strong>我的共享范围</strong><small>仅当天 · 体重和历史记录不共享</small></div><div className="sharing-switches">
      <label><input type="checkbox" disabled={busy} checked={(pendingSharing??c.state.me.sharing).food} onChange={e=>void sharing('food',e.target.checked)}/>饮食记录</label>
      <label><input type="checkbox" disabled={busy} checked={(pendingSharing??c.state.me.sharing).exercise} onChange={e=>void sharing('exercise',e.target.checked)}/>运动记录</label>
      <button className="text-action" onClick={()=>void c.refresh()}><RefreshCw size={13}/>刷新</button>
    </div></div>
    {error&&<p role="alert" className="companion-error">{error}</p>}
    <InviteDialog key={c.state.me.id} open={invite} onClose={()=>setInvite(false)}/>
    <FriendDayDialog friend={c.state.friends.find(f=>f.id===selected)} onClose={()=>setSelected(undefined)}/>
  </section>;
}
