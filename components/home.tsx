'use client';
import {Carrot, Sparkles, Moon, Sun, Heart, CalendarDays, Utensils, Footprints, Check, Music, RotateCw, Feather, Hand, RefreshCcw, Scale, Share2} from 'lucide-react';
import {IconTile, LinkButton, Meter, SectionTitle} from './ui';
import {usePet} from './pet-context';
import {pets} from '@/lib/pets';
import {PetStage} from './pet-stage';
import type {Motion, Outfit, Save} from '@/lib/types';
import {useCompanions} from './companion-context';
import {FriendDayDialog} from './companion-ui';
import {FamilyShare} from './family-share';
import {useEffect,useState, type ReactNode} from 'react';
import { ProfileModal } from './profile-modal';
import { SharePoster } from './share-poster'; // 👈 引入海报组件

export type Tab = 'home' | 'food' | 'move' | 'growth' | 'plan';
export type Pose = {motion:Motion; tick:number};
export type Level = {level:number; current:number; max:number; total:number};
type HomeProps = {
  go:(tab:Tab)=>void; pose:Pose; outfit:Outfit; sleeping:boolean; bubble:string; xp:Level; 
  foodDone:boolean; moveDone:boolean; careDone:boolean; dayLabel:string; onAction:(action:Motion)=>void; save: Save; petPicker: ReactNode;
};

export function Home({go, pose, outfit, sleeping, bubble, xp, foodDone, moveDone, careDone, dayLabel, onAction, save, petPicker}:HomeProps) {
  const pet=usePet();
  const companions=useCompanions();
  const [mode,setMode]=useState<'solo'|'friends'>('solo');
  useEffect(()=>{const frame=requestAnimationFrame(()=>{try{if(sessionStorage.getItem('fitmate.house.mode')==='friends')setMode('friends');}catch{}});return ()=>cancelAnimationFrame(frame);},[]);
  function chooseMode(next:'solo'|'friends'){setMode(next);try{sessionStorage.setItem('fitmate.house.mode',next);}catch{}}
  const [selectedFriendId,setSelectedFriendId]=useState<string>();
  const selectedFriend=companions.state?.friends.find(friend=>friend.id===selectedFriendId);
  const friends=mode==='friends'?(companions.state?.friends??[]).map(friend=>({id:friend.id,name:friend.name,type:friend.pet.type,outfit:friend.outfit})):[];
  const [showProfile, setShowProfile] = useState<boolean>();
  const [showPoster, setShowPoster] = useState(false); // 👈 控制海报弹窗的状态
  const [selectedDate, setSelectedDate] = useState('');
  const weights = save.userProfile?.weights ?? [];
  const selectedWeight = weights.find(record => record.date === selectedDate) ?? weights.at(-1);
  const viewDate = selectedWeight?.date ?? '';
  const currentWeight = selectedWeight?.weight;
  const maxWeight = weights.reduce((highest, record) => Math.max(highest, record.weight), 0);
  const goal = save.userProfile?.targetWeight;
  const isGoalReached = currentWeight !== undefined && goal !== undefined && currentWeight <= goal;
  const badgeCount = currentWeight === undefined ? 0 : Math.max(0, Math.floor(maxWeight - currentWeight));

  const tasks = [
    {title:'记录一餐', detail:'为今天留下一点好滋味', icon:Utensils, tone:'pink', done:foodDone, value:'+15 XP', action:()=>go('food')},
    {title:'动一动，或休息', detail:'按自己的节奏照顾身体', icon:Footprints, tone:'green', done:moveDone, value:'+10–20 XP', action:()=>go('move')},
    {title:`陪${pet.name}玩`, detail:'给你的小伙伴一点陪伴', icon:Heart, tone:'lilac', done:careDone, value:'+5 XP', action:()=>onAction('pet')},
  ];

  return <>
    <header className="welcome">
      <div><div className="eyebrow"><Sun size={15}/> THE LITTLE THINGS CLUB</div><h1>你好，欢迎回到小屋<span>。</span></h1><p>和{pet.name}一起，把照顾自己变成一件可爱的小事。</p></div>
      <span className="date-pill"><CalendarDays size={16}/>{dayLabel}</span>
    </header>
    <div className="home-grid">
      <section className="card room-card" aria-label="伙伴小屋">
        <div className="room-heading"><div><div className="room-kicker"><span/> {pet.name}的房间</div><h2>伙伴小屋</h2></div><div className="room-tools"><span className="live-pill"><span/> {sleeping?'休息中':'在小屋'}</span>{petPicker}</div></div>
        <div className="room-mode-bar"><div className="room-mode" aria-label="小屋模式">
          <button type="button" aria-pressed={mode==='solo'} onClick={()=>chooseMode('solo')}>单人小屋</button>
          <button type="button" aria-pressed={mode==='friends'} onClick={()=>chooseMode('friends')}>好友小屋{companions.state?.friends.length?` · ${companions.state.friends.length}`:''}</button>
        </div><span>{mode==='solo'?'留一点时间给自己':'点点好友宠物，看看搭子的今天'}</span></div>
        
        <PetStage 
          key={`pet-${currentWeight || 'none'}-${badgeCount}-${isGoalReached}`}
          pose={pose} 
          outfit={outfit} 
          onPet={()=>onAction('pet')} 
          bubble={bubble} 
          userProfile={save?.userProfile} 
          targetWeight={currentWeight} 
          badgeCount={badgeCount} 
          isGoalReached={isGoalReached} 
          friends={friends}
          onSelectFriend={setSelectedFriendId}
        />
        
        <div className="action-bar">
          <button className="care-button pink" onClick={()=>onAction('eat')}><Carrot size={19}/>喂食</button>
          <button className="care-button green" onClick={()=>onAction('jump')}><Sparkles size={19}/>玩耍</button>
          <button className="care-button lilac" onClick={()=>onAction('sleep')}>{sleeping?<Sun size={19}/>:<Moon size={19}/>} {sleeping?'叫醒':'休息'}</button>
          
          <button className="care-button pink" onClick={()=>onAction('wave')}><Hand size={19}/>打招呼</button>
          <button className="care-button green" onClick={()=>onAction('roll')}><RefreshCcw size={19}/>打滚</button>

          {xp.level >= 3 && (
            <button className="care-button pink" onClick={()=>onAction('dance')} style={{ animation: 'pulse 2s infinite' }}><Music size={19}/>跳舞</button>
          )}
          {xp.level >= 5 && (
            <button className="care-button green" onClick={()=>onAction('spin')}><RotateCw size={19}/>转圈圈</button>
          )}
          {xp.level >= 8 && (
            <button className="care-button lilac" onClick={()=>onAction('tickle')}><Feather size={19}/>挠痒痒</button>
          )}
        </div>
      </section>
      
      <aside className="home-side">
        <section className="card profile">
          <div className="profile-top"><div className="mini-bunny" data-avatar={pet.type} aria-hidden="true">
            {pet.type !== 'bunny' && pets.find(option => option.id === pet.type)?.icon}
          </div><div><div className="micro">MY LITTLE MATE</div><div className="name-row"><h2>{pet.name}</h2><span className="level-tag">Lv. {xp.level}</span></div></div></div>
          <span className="mood"><Heart size={13} fill="currentColor"/> {sleeping?'睡得香香':'心情不错'}</span>
          <div className="meter-label"><span>成长经验</span><strong>{xp.current} / {xp.max} XP</strong></div><Meter current={xp.current} max={xp.max}/>
          <LinkButton onClick={()=>go('growth')} diagonal>查看成长手账</LinkButton>
          
          {/* 👇 按钮区域：记录体重 + 生成战报 */}
          <div style={{ marginTop: '12px', display: 'flex', gap: '8px', justifyContent: 'center' }}>
            <button 
              onClick={() => setShowProfile(true)} 
              style={{ flex: 1, background: '#fce7f3', color: '#be185d', border: 'none', padding: '8px', borderRadius: '16px', fontSize: '12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
            >
              <Scale size={14} /> 记录体重
            </button>
            <button 
              onClick={() => setShowPoster(true)} 
              style={{ flex: 1, background: '#fff', color: '#be185d', border: '1px dashed #be185d', padding: '8px', borderRadius: '16px', fontSize: '12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
            >
              <Share2 size={14} /> 生成战报
            </button>
          </div>
        </section>
        <section className="card tasks">
          <SectionTitle title="今日小任务" detail="每一小步都值得开心"><span className="count-pill">{Number(foodDone)+Number(moveDone)+Number(careDone)} / 3</span></SectionTitle>
          <div className="task-list">{tasks.map(t=><button key={t.title} type="button" className="task" onClick={t.action}><IconTile tone={t.tone}><t.icon size={17}/></IconTile><span><strong>{t.title}</strong><small>{t.detail}</small></span><span className={t.done?'task-check':'xp-pill'}>{t.done?<Check size={15}/>:t.value}</span></button>)}</div>
        </section>
      </aside>
    </div>
    {mode==='friends'&&<FamilyShare key={`sharing-${companions.state?.me.id??'personal'}`}/>}
    <FriendDayDialog key={`friend-${companions.state?.me.id??'personal'}-${selectedFriendId??''}`} friend={selectedFriend} onClose={()=>setSelectedFriendId(undefined)}/>
    {/* 👇 挂载体重弹窗 */}
    <ProfileModal 
      save={save} 
      isOpen={showProfile===true}
      onClose={() => setShowProfile(false)} 
      currentViewDate={viewDate}
      onSelectDate={setSelectedDate}
    />

    {/* 👇 挂载战报海报组件 */}
    <SharePoster 
      isOpen={showPoster} 
      onClose={() => setShowPoster(false)} 
      save={save} 
      currentWeight={currentWeight} 
      maxWeight={maxWeight} 
      badgeCount={badgeCount} 
      xp={xp} 
      aiQuote="每天进步一点点，你已经比昨天的自己更棒啦！每一滴汗水都不会辜负你，继续加油！" 
    />
  </>;
}
