'use client';
import {usePet} from './pet-context';
import dynamic from 'next/dynamic';
import {Component, useEffect, useRef, useState, type ReactNode} from 'react';
import {Hand} from 'lucide-react';
import type {Pose} from './home';
import type {Outfit, UserProfile} from '@/lib/types';
import type {SceneFriend} from './bunny-scene';
import {pets} from '@/lib/pets';

const Scene=dynamic(()=>import('./bunny-scene'),{ssr:false,loading:()=> <span className="scene-loading">正在布置 3D 小屋…</span>});
function Fallback({pose,outfit,friends=[],onSelectFriend}:{pose:Pose;outfit:Outfit;friends?:SceneFriend[];onSelectFriend?:(id:string)=>void}){
  return <><div key={pose.tick} className="stage-fallback-art" data-motion={pose.motion} data-outfit={outfit} aria-hidden="true"/>
    {friends.length>0&&<div className="stage-fallback-friends">{friends.map(f=><button type="button" key={f.id} aria-label={`查看好友${f.name ?? '好友'}当天记录`} onClick={()=>onSelectFriend?.(f.id)}><span aria-hidden="true">{pets.find(p=>p.id===(f.type??'tiger'))?.icon??'🐯'}</span><small>{f.name ?? '布丁虎'}</small></button>)}</div>}
    <span className="scene-loading">轻量插画模式 · 仍可互动</span></>;
}
class SceneBoundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}

export function PetStage({pose,outfit,onPet,bubble,compact,userProfile,targetWeight,badgeCount,isGoalReached,friends=[],onSelectFriend}:{pose:Pose;outfit:Outfit;onPet?:()=>void;bubble:string;compact?:boolean;userProfile?:UserProfile;targetWeight?:number;badgeCount?:number;isGoalReached?:boolean;friends?:SceneFriend[];onSelectFriend?:(id:string)=>void}){
  const pet=usePet();
  const container=useRef<HTMLDivElement>(null);
  const [status,setStatus]=useState<'loading'|'ready'|'fallback'>('loading');
  const [active,setActive]=useState(true);
  const [reduced,setReduced]=useState(false);
  useEffect(()=>{
    const el=container.current;
    let visible=true;
    const update=()=>setActive(visible&&!document.hidden);
    const observer=el&&'IntersectionObserver' in window?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}):undefined;
    if(el)observer?.observe(el);
    document.addEventListener('visibilitychange',update);
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion=()=>setReduced(media.matches);
    media.addEventListener('change',updateMotion);
    const frame=requestAnimationFrame(()=>{
      update();updateMotion();
      try {
        const context=document.createElement('canvas').getContext('webgl2',{powerPreference:'low-power'});
        setStatus(context?'ready':'fallback');
        context?.getExtension('WEBGL_lose_context')?.loseContext();
      }catch{setStatus('fallback');}
    });
    return ()=>{cancelAnimationFrame(frame);observer?.disconnect();document.removeEventListener('visibilitychange',update);media.removeEventListener('change',updateMotion);};
  },[]);
  return <div className="stage" ref={container} data-pet={pet.type} data-scene={status} data-motion={pose.motion} data-has-friends={friends.length>0} data-friend-count={friends.length}>
    {/* 👇 把好友列表传给 3D 场景，让伙伴们同框 */}
    {status==='ready'?<SceneBoundary fallback={<Fallback pose={pose} outfit={outfit} friends={friends} onSelectFriend={onSelectFriend}/>}><Scene type={pet.type} pose={pose} outfit={outfit} active={active} reduced={reduced} onContextLost={()=>setStatus('fallback')} userProfile={userProfile} targetWeight={targetWeight} badgeCount={badgeCount} isGoalReached={isGoalReached} friends={friends} onSelectFriend={onSelectFriend}/></SceneBoundary>:status==='fallback'?<Fallback pose={pose} outfit={outfit} friends={friends} onSelectFriend={onSelectFriend}/>:<span className="scene-loading">正在布置 3D 小屋…</span>}
    {status==='ready' && friends.length>0 && !compact && <div className="stage-friend-controls" aria-label="好友宠物">
      {friends.map(friend=><button type="button" key={friend.id} aria-label={`查看好友${friend.name ?? '好友'}当天记录`} onClick={()=>onSelectFriend?.(friend.id)}>
        <span aria-hidden="true">{pets.find(p=>p.id===(friend.type??'tiger'))?.icon}</span> {friend.name ?? '好友'} · 查看今天
      </button>)}
    </div>}
    <div className="bubble" role={compact?undefined:"status"}>{bubble}</div>
    {!compact&&<><button type="button" className="pet-target" onClick={onPet} aria-label={`摸摸${pet.name}`}/>
    <div className="stage-hint"><Hand size={11}/> {friends.length ? `点击${pet.name}互动 · 点击好友宠物看记录` : `点击${pet.name}互动`}</div></>}
  </div>;
}
