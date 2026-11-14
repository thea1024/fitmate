// @ts-nocheck
import {Gift, Heart, LockKeyhole, Sparkles, Ribbon, Check, Footprints, Utensils, Moon, Sprout, Glasses, Crown, Shirt, Wand2, Zap, Bird, HardHat} from 'lucide-react';
import {Heading, SectionTitle, Meter, IconTile, Empty} from './ui';
import {outfits, rewards, rewardLabels, type Award, type Outfit} from '@/lib/types';
import type {Level} from './home';
import { FamilyShare } from './family-share';
import { repository } from '@/lib/repository';

const icons = {care:Heart,food:Utensils,exercise:Footprints,rest:Moon};

// 👇 更新后的图标和颜色字典
const outfitIcons: Record<string, any> = {
  none: Sprout,
  bow: Ribbon,
  lilac: Sparkles,
  glasses: Glasses,
  headband: Shirt,
  scarf: Shirt,    // 红围巾用衣服图标
  crown: Crown,
  helmet: HardHat, // 头盔用安全帽图标
  magic: Wand2,
  wings: Bird,     // 翅膀用小鸟图标
};

const outfitTones: Record<string, string> = {
  none: 'green',
  bow: 'pink',
  lilac: 'lilac',
  glasses: 'lilac',
  headband: 'green',
  scarf: 'pink',
  crown: 'pink',
  helmet: 'lilac',
  magic: 'lilac',
  wings: 'green',
};

export function Growth({xp,awards,outfit,onOutfit}:{xp:Level;awards:Award[];outfit:Outfit;onOutfit:(outfit:Outfit)=>void}){
  
  // 👇 处理共享数据合并
  const handleMerge = (friendData: any) => {
    const currentSave = repository.read().save;
    
    // 去重合并饮食
    const newFoods = [...currentSave.foods];
    friendData.foods.forEach((f: any) => {
      if (!newFoods.some(existing => existing.id === f.id)) newFoods.push(f);
    });

    // 去重合并运动
    const newExercises = [...currentSave.exercises];
    friendData.exercises.forEach((e: any) => {
      if (!newExercises.some(existing => existing.id === e.id)) newExercises.push(e);
    });

    // 合并成员列表
    const newMembers = currentSave.members || [];
    if (!newMembers.some(m => m.name === friendData.name)) {
      newMembers.push({ id: crypto.randomUUID(), name: friendData.name, outfit: friendData.outfit, xp: friendData.xp });
    }

    // 保存回本地
    repository.write({ 
      ...currentSave, 
      foods: newFoods, 
      exercises: newExercises, 
      members: newMembers 
    });
  };

  // 👇 一键满级功能（修复了同一天经验不叠加的 bug，自动往前推300天）
  const handleMaxLevel = () => {
    const currentSave = repository.read().save;
    const newAwards = [...currentSave.awards];
    
    for(let i=0; i<300; i++) {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - i); // 每天往前推一天
      newAwards.push({
        kind: 'exercise',
        day: pastDate.toISOString().split('T')[0],
        at: pastDate.getTime() 
      });
    }
    repository.write({ ...currentSave, awards: newAwards });
    alert('⚡ 成功注入神力！你现在是满级大佬了！');
    window.location.reload();
  };

  return <>
    <Heading label="GROWTH JOURNAL" title="成长手账" subtitle="好好吃饭，适量动一动，也记得休息。糯米陪你慢慢来。"/>
    <div className="content-grid">
      <div className="stack">
        <section className="card panel growth-hero"><div className="growth-bunny" aria-hidden="true"/><div className="growth-content"><span className="level-tag">Lv. {xp.level}</span><h2>糯米在长大</h2><p>每一个照顾自己的小动作，都能在这里留下痕迹。</p><div className="meter-label"><span>距离下一等级</span><strong>{xp.current} / {xp.max} XP</strong></div><Meter current={xp.current} max={xp.max}/><small>累计获得 {xp.total} XP</small></div></section>
        
        <section className="card panel">
          <SectionTitle title="糯米的衣橱" detail="解锁后，可在小屋里看到新装扮。"><IconTile tone="lilac"><Gift size={19}/></IconTile></SectionTitle>
          <div className="outfit-list">
            {outfits.map((o) => {
              const locked = xp.level < o.level;
              const Icon = outfitIcons[o.id] || Sparkles; 
              const tone = outfitTones[o.id] || 'pink';
              
              return (
                <button 
                  key={o.id} 
                  type="button" 
                  className={'outfit ' + (outfit === o.id ? 'equipped' : '')} 
                  disabled={locked} 
                  onClick={() => onOutfit(o.id)} 
                  aria-pressed={outfit === o.id}
                >
                  <IconTile tone={tone}><Icon size={19}/></IconTile>
                  <span>
                    <strong>{o.label}</strong>
                    <small>{o.description}</small>
                  </span>
                  <span className="outfit-status">
                    {locked ? <><LockKeyhole size={14}/> Lv. {o.level}</> : outfit === o.id ? <><Check size={15}/> 使用中</> : '穿戴'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
      
      <section className="card panel">
        <SectionTitle title="成长足迹" detail="最近 20 次获得经验的记录"/>
        
        {/* 👇 给列表加上最大高度和滚动条 */}
        <div style={{ maxHeight: '460px', overflowY: 'auto', paddingRight: '8px' }}>
          {awards.length === 0 ? (
            <Empty icon={<Sprout size={22}/>} title="手账还没写下第一笔" description="记录一餐或陪糯米玩，就会在这里留下足迹。"/>
          ) : (
            <ul className="record-list" style={{ margin: 0 }}>
              {awards.slice(-20).reverse().map(a => {
                const Icon = icons[a.kind];
                return (
                  <li className="record" key={a.day + a.kind}>
                    <IconTile tone={a.kind === 'exercise' ? 'green' : 'pink'}><Icon size={17}/></IconTile>
                    <span className="record-name"><strong>{rewardLabels[a.kind]}</strong><small>{a.day}</small></span>
                    <strong className="reward-text">+{rewards[a.kind]} XP</strong>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        
        <p className="soft-note">每天可各获得一次饮食、陪伴与活动经验。休息和运动共享当日活动奖励；中断打卡不会扣经验。</p>
      </section>
    </div>
    
    {/* 👇 体验满级的作弊按钮 */}
    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '24px', marginBottom: '24px' }}>
      <button 
        onClick={handleMaxLevel}
        style={{ padding: '12px 32px', backgroundColor: '#fef08a', color: '#854d0e', border: '2px dashed #facc15', borderRadius: '24px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(250, 204, 21, 0.3)' }}
      >
        <Zap size={18} /> 开发者测试：一键满级解锁全部装扮
      </button>
    </div>

    {/* 👇 挂载共享面板 */}
    <FamilyShare save={repository.read().save} onMerge={handleMerge} />
  </>;
}