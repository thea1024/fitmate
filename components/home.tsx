'use client';
import {Carrot, Sparkles, Moon, Sun, PawPrint, Heart, CalendarDays, Utensils, Footprints, Check, Sprout, ArrowUpRight, ChevronRight} from 'lucide-react';
import {IconTile, LinkButton, Meter, SectionTitle} from './ui';
import {PetStage} from './pet-stage';
import type {Motion, Outfit} from '@/lib/types';

export type Tab = 'home' | 'food' | 'move' | 'growth';
export type Pose = {motion:Motion; tick:number};
export type Level = {level:number; current:number; max:number; total:number};
type HomeProps = {go:(tab:Tab)=>void; pose:Pose; outfit:Outfit; sleeping:boolean; bubble:string; xp:Level; foodDone:boolean; moveDone:boolean; careDone:boolean; dayLabel:string; onAction:(action:Motion)=>void};
export function Home({go, pose, outfit, sleeping, bubble, xp, foodDone, moveDone, careDone, dayLabel,onAction}:HomeProps) {
  const tasks = [
    {title:'记录一餐', detail:'为今天留下一点好滋味', icon:Utensils, tone:'pink', done:foodDone, value:'+15 XP', action:()=>go('food')},
    {title:'动一动，或休息', detail:'按自己的节奏照顾身体', icon:Footprints, tone:'green', done:moveDone, value:'+10–20 XP', action:()=>go('move')},
    {title:'陪糯米玩', detail:'给你的兔兔一点陪伴', icon:Heart, tone:'lilac', done:careDone, value:'+5 XP', action:()=>onAction('pet')},
  ];
  return <>
    <header className="welcome">
      <div><div className="eyebrow"><Sun size={15}/> THE LITTLE THINGS CLUB</div><h1>你好，欢迎回到小屋<span>。</span></h1><p>和糯米一起，把照顾自己变成一件可爱的小事。</p></div>
      <span className="date-pill"><CalendarDays size={16}/>{dayLabel}</span>
    </header>
    <div className="home-grid">
      <section className="card room-card" aria-label="兔兔小屋">
        <div className="room-heading"><div><div className="room-kicker"><span/> 001 / 糯米的房间</div><h2>兔兔小屋</h2></div><span className="live-pill"><span/> {sleeping?'休息中':'在小屋'}</span></div>
        <PetStage pose={pose} outfit={outfit} onPet={()=>onAction('pet')} bubble={bubble}/>
        <div className="action-bar">
          <button className="care-button pink" onClick={()=>onAction('eat')}><Carrot size={19}/>喂食</button>
          <button className="care-button green" onClick={()=>onAction('jump')}><Sparkles size={19}/>玩耍</button>
          <button className="care-button lilac" onClick={()=>onAction('sleep')}>{sleeping?<Sun size={19}/>:<Moon size={19}/>} {sleeping?'叫醒':'休息'}</button>
        </div>
      </section>
      <aside className="home-side">
        <section className="card profile">
          <div className="profile-top"><div className="mini-bunny" aria-hidden="true"/><div><div className="micro">MY LITTLE MATE</div><div className="name-row"><h2>糯米</h2><span className="level-tag">Lv. {xp.level}</span></div></div></div>
          <span className="mood"><Heart size={13} fill="currentColor"/> {sleeping?'睡得香香':'心情不错'}</span>
          <div className="meter-label"><span>成长经验</span><strong>{xp.current} / {xp.max} XP</strong></div><Meter current={xp.current} max={xp.max}/>
          <LinkButton onClick={()=>go('growth')} diagonal>查看成长手账</LinkButton>
        </section>
        <section className="card tasks">
          <SectionTitle title="今日小任务" detail="每一小步都值得开心"><span className="count-pill">{Number(foodDone)+Number(moveDone)+Number(careDone)} / 3</span></SectionTitle>
          <div className="task-list">{tasks.map(t=><button key={t.title} type="button" className="task" onClick={t.action}><IconTile tone={t.tone}><t.icon size={17}/></IconTile><span><strong>{t.title}</strong><small>{t.detail}</small></span><span className={t.done?'task-check':'xp-pill'}>{t.done?<Check size={15}/>:t.value}</span></button>)}</div>
        </section>
      </aside>
    </div>
    <section className="quick-grid" aria-label="快捷记录">
      <button className="card quick" onClick={()=>go('food')}><IconTile><Utensils size={20}/></IconTile><span><strong>记一餐</strong><small>今天吃了什么好吃的？</small></span><ArrowUpRight size={18}/></button>
      <button className="card quick" onClick={()=>go('move')}><IconTile tone="green"><Sprout size={21}/></IconTile><span><strong>动一下</strong><small>散散步也算很棒的一天。</small></span><ArrowUpRight size={18}/></button>
      <button className="card quick" onClick={()=>onAction('pet')}><IconTile tone="lilac"><PawPrint size={20}/></IconTile><span><strong>摸摸糯米</strong><small>小兔子在等你的摸摸。</small></span><ChevronRight size={18}/></button>
    </section>
  </>;
}
