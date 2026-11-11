import {Gift, Heart, LockKeyhole, Sparkles, Ribbon, Check, Footprints, Utensils, Moon, Sprout} from 'lucide-react';
import {Heading, SectionTitle, Meter, IconTile, Empty} from './ui';
import {outfits, rewards, rewardLabels, type Award, type Outfit} from '@/lib/types';
import type {Level} from './home';
const icons = {care:Heart,food:Utensils,exercise:Footprints,rest:Moon};
export function Growth({xp,awards,outfit,onOutfit}:{xp:Level;awards:Award[];outfit:Outfit;onOutfit:(outfit:Outfit)=>void}){
  return <>
    <Heading label="GROWTH JOURNAL" title="成长手账" subtitle="好好吃饭，适量动一动，也记得休息。糯米陪你慢慢来。"/>
    <div className="content-grid">
      <div className="stack">
        <section className="card panel growth-hero"><div className="growth-bunny" aria-hidden="true"/><div className="growth-content"><span className="level-tag">Lv. {xp.level}</span><h2>糯米在长大</h2><p>每一个照顾自己的小动作，都能在这里留下痕迹。</p><div className="meter-label"><span>距离下一等级</span><strong>{xp.current} / {xp.max} XP</strong></div><Meter current={xp.current} max={xp.max}/><small>累计获得 {xp.total} XP</small></div></section>
        <section className="card panel"><SectionTitle title="糯米的衣橱" detail="解锁后，可在小屋里看到新装扮。"><IconTile tone="lilac"><Gift size={19}/></IconTile></SectionTitle><div className="outfit-list">{outfits.map((o,i)=>{
          const locked=xp.level<o.level;
          const Icon=[Sprout,Ribbon,Sparkles][i];
          return <button key={o.id} type="button" className={'outfit '+(outfit===o.id?'equipped':'')} disabled={locked} onClick={()=>onOutfit(o.id)} aria-pressed={outfit===o.id}><IconTile tone={['green','pink','lilac'][i]}><Icon size={19}/></IconTile><span><strong>{o.label}</strong><small>{o.description}</small></span><span className="outfit-status">{locked?<><LockKeyhole size={14}/> Lv. {o.level}</>:outfit===o.id?<><Check size={15}/> 使用中</>:'穿戴'}</span></button>;
        })}</div></section>
      </div>
      <section className="card panel"><SectionTitle title="成长足迹" detail="最近 20 次获得经验的记录"/>{awards.length===0?<Empty icon={<Sprout size={22}/>} title="手账还没写下第一笔" description="记录一餐或陪糯米玩，就会在这里留下足迹。"/>:<ul className="record-list">{awards.slice(-20).reverse().map(a=>{
        const Icon=icons[a.kind];return <li className="record" key={a.day+a.kind}><IconTile tone={a.kind==='exercise'?'green':'pink'}><Icon size={17}/></IconTile><span className="record-name"><strong>{rewardLabels[a.kind]}</strong><small>{a.day}</small></span><strong className="reward-text">+{rewards[a.kind]} XP</strong></li>;
      })}</ul>}<p className="soft-note">每天可各获得一次饮食、陪伴与活动经验。休息和运动共享当日活动奖励；中断打卡不会扣经验。</p></section>
    </div>
  </>;
}
