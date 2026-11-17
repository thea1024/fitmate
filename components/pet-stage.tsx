'use client';
import {usePet} from './pet-context';
import dynamic from 'next/dynamic';
import {Component, useEffect, useRef, useState, type ReactNode} from 'react';
import {Hand} from 'lucide-react';
import type {Pose} from './home';
import type {Outfit, UserProfile} from '@/lib/types';

const Scene=dynamic(()=>import('./bunny-scene'),{ssr:false,loading:()=> <span className="scene-loading">正在布置 3D 小屋…</span>});
function Fallback({pose,outfit}:{pose:Pose;outfit:Outfit}){
  return <><div key={pose.tick} className="stage-fallback-art" data-motion={pose.motion} data-outfit={outfit} aria-hidden="true"/><span className="scene-loading">轻量插画模式 · 仍可互动</span></>;
}
class SceneBoundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}

export function PetStage({pose,outfit,onPet,bubble,compact,userProfile,targetWeight,badgeCount,isGoalReached}:{pose:Pose;outfit:Outfit;onPet?:()=>void;bubble:string;compact?:boolean;userProfile?:UserProfile;targetWeight?:number;badgeCount?:number;isGoalReached?:boolean}){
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
  return <div className="stage" ref={container} data-pet={pet.type} data-scene={status} data-motion={pose.motion}>
    {/* 👇 把 isGoalReached 传给底层 3D 场景 */}
    {status==='ready'?<SceneBoundary fallback={<Fallback pose={pose} outfit={outfit}/>}><Scene type={pet.type} pose={pose} outfit={outfit} active={active} reduced={reduced} onContextLost={()=>setStatus('fallback')} userProfile={userProfile} targetWeight={targetWeight} badgeCount={badgeCount} isGoalReached={isGoalReached}/></SceneBoundary>:status==='fallback'?<Fallback pose={pose} outfit={outfit}/>:<span className="scene-loading">正在布置 3D 小屋…</span>}
    <div className="bubble" role={compact?undefined:"status"}>{bubble}</div>
    {!compact&&<><button type="button" className="pet-target" onClick={onPet} aria-label={`摸摸${pet.name}`}/>
    <div className="stage-hint"><Hand size={11}/> 点击{pet.name}互动</div></>}
  </div>;
}