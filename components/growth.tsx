'use client';
import {Gift, Heart, LockKeyhole, Sparkles, Ribbon, Check, Footprints, Utensils, Moon, Sprout, Glasses, Crown, Shirt, Wand2, Bird, HardHat, type LucideIcon} from 'lucide-react';
import {Heading, SectionTitle, Meter, IconTile, Empty} from './ui';
import {outfits, rewards, rewardLabels, type Outfit, type Save} from '@/lib/types';
import type {Level} from './home';
import {FamilyShare, type FamilyInvite} from './family-share';
import {repository} from '@/lib/repository';
import {usePet} from './pet-context';
import {dayKey, hasReward} from '@/lib/domain';
import {pets} from '@/lib/pets';

const icons = {care:Heart,food:Utensils,exercise:Footprints,rest:Moon};
const wardrobe: Record<Outfit, {icon:LucideIcon; tone:string}> = {
  none:{icon:Sprout,tone:'green'}, bow:{icon:Ribbon,tone:'pink'}, lilac:{icon:Sparkles,tone:'lilac'},
  glasses:{icon:Glasses,tone:'lilac'}, headband:{icon:Shirt,tone:'green'}, scarf:{icon:Shirt,tone:'pink'},
  crown:{icon:Crown,tone:'pink'}, helmet:{icon:HardHat,tone:'lilac'}, magic:{icon:Wand2,tone:'lilac'},
  wings:{icon:Bird,tone:'green'},
};

export function Growth({xp,save,onOutfit}:{xp:Level;save:Save;onOutfit:(outfit:Outfit)=>void}) {
  const pet = usePet();
  const {awards, outfit} = save;
  const nextOutfit = outfits.find(item => xp.level < item.level);
  const history = awards.slice(-20).reverse();
  const petName = pet.type === 'bunny' && pet.name === '糯米兔' ? '糯米' : pet.name;

  function handleMerge(friend: FamilyInvite) {
    const current = repository.read().save;
    const foods = [...current.foods];
    const exercises = [...current.exercises];
    for (const item of friend.foods) if (!foods.some(food => food.id === item.id)) foods.push(item);
    for (const item of friend.exercises) if (!exercises.some(exercise => exercise.id === item.id)) exercises.push(item);
    const members = [...(current.members ?? [])];
    if (!members.some(member => member.name === friend.name)) {
      members.push({id:crypto.randomUUID(),name:friend.name,outfit:friend.outfit,xp:friend.xp});
    }
    repository.write({...current,foods,exercises,members});
  }

  function unlockForTesting() {
    const current = repository.read().save;
    const awards = [...current.awards];
    // Use separate days to respect the daily reward limit after a reload.
    for (let i = 0; i < 400; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const day = dayKey(date);
      if (!hasReward(awards,'exercise',day)) awards.push({kind:'exercise',day,at:date.getTime()});
    }
    repository.write({...current,awards});
  }

  return <>
    <Heading label="GROWTH JOURNAL" title="成长手账" subtitle={`和${petName}一起记下每一点进步。`}/>
    <div className="growth-grid">
      <section className="card panel journal-panel growth-hero">
        <SectionTitle title={`${petName}在长大`} detail="累计经验与升级进度">
          <IconTile tone="pink"><Sprout size={19}/></IconTile>
        </SectionTitle>
        <div className="growth-summary">
          <div className="mini-bunny growth-avatar" data-avatar={pet.type} aria-hidden="true">
            {pet.type !== 'bunny' && pets.find(option => option.id === pet.type)?.icon}
          </div>
          <div className="growth-content">
            <div className="growth-level"><span className="level-tag">Lv. {xp.level}</span><small>累计 {xp.total.toLocaleString('zh-CN')} XP</small></div>
            <div className="meter-label"><span>距离下一等级</span><strong>{xp.current} / {xp.max} XP</strong></div>
            <Meter current={xp.current} max={xp.max}/>
          </div>
        </div>
        <p className="soft-note">{nextOutfit ? `升到 Lv. ${nextOutfit.level} 可解锁「${nextOutfit.label}」。` : '衣橱的装扮已全部解锁。'}</p>
      </section>

      <section className="card panel journal-panel">
        <SectionTitle title="成长足迹" detail="最近 20 次获得经验的记录">
          <IconTile tone="green"><Footprints size={19}/></IconTile>
        </SectionTitle>
        <div className="journal-scroll history-scroll" role="region" aria-label="成长经验记录" tabIndex={history.length ? 0 : undefined}>
          {history.length ? (
            <ul className="record-list">
              {history.map(award => {
                const Icon = icons[award.kind];
                return <li className="record" key={award.day + award.kind}>
                  <IconTile tone={award.kind === 'exercise' ? 'green' : 'pink'}><Icon size={17}/></IconTile>
                  <span className="record-name"><strong>{award.kind === 'care' ? `陪${petName}玩` : rewardLabels[award.kind]}</strong><small>{award.day}</small></span>
                  <strong className="reward-text">+{rewards[award.kind]} XP</strong>
                </li>;
              })}
            </ul>
          ) : <Empty icon={<Sprout size={22}/>} title="还没有成长记录" description="记录一餐或陪宠物玩，就会在这里留下足迹。"/>}
        </div>
        <p className="soft-note">饮食、陪伴和活动每天各获一次经验。无打卡也不会扣经验。</p>
      </section>

      <section className="card panel journal-panel wardrobe-card">
        <SectionTitle title={`${petName}的衣橱`} detail={`已解锁 ${outfits.filter(item => item.level <= xp.level).length} / ${outfits.length} 件装扮`}>
          <div className="wardrobe-tools">
            <IconTile tone="lilac"><Gift size={19}/></IconTile>
            <button type="button" className="wardrobe-test" title="写入本地测试经验，解锁全部装扮" onClick={unlockForTesting}>开发者测试</button>
          </div>
        </SectionTitle>
        <div className="journal-scroll wardrobe-scroll" role="region" aria-label="装扮列表，向下滚动查看更多" tabIndex={0}>
          <div className="outfit-list">
            {outfits.map(item => {
              const locked = xp.level < item.level;
              const equipped = outfit === item.id;
              const {icon:Icon,tone} = wardrobe[item.id];
              return <button key={item.id} type="button" className={`outfit${equipped ? ' equipped' : ''}`}
                disabled={locked} aria-pressed={equipped} onClick={() => onOutfit(item.id)}>
                <IconTile tone={tone}><Icon size={19}/></IconTile>
                <span><strong>{item.label}</strong><small>{item.description}</small></span>
                <span className="outfit-status">{locked ? <><LockKeyhole size={14}/> Lv. {item.level}</> : equipped ? <><Check size={15}/> 使用中</> : '穿戴'}</span>
              </button>;
            })}
          </div>
        </div>
      </section>

      <FamilyShare save={save} onMerge={handleMerge}/>
    </div>
  </>;
}
