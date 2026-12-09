'use client';
import { PlanPage } from './plan';
import { ChatBox } from './chat';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Rabbit, House, Utensils, Footprints, Sparkles, Sprout, Check, X, ChevronRight, Calendar } from 'lucide-react';
import { Home, type Tab, type Pose } from './home';
import { Growth } from './growth';
import { ExercisePage, FoodPage } from './records';
import {PetContext} from './pet-context';
import {PetPicker} from './pet-picker';
import {petProfile} from '@/lib/pets';
import {DemoSwitcher} from './companion-ui';
import {useCompanions} from './companion-context';
import {companionDay} from '@/lib/companions';
import { PetStage } from './pet-stage';
import { award, canWear, dayKey, hasReward, progress, putExercise, putFood, type Mutation } from '@/lib/domain';
import { repository } from '@/lib/repository';
import type { ExerciseInput, FoodInput, Motion, Outfit } from '@/lib/types';

const tabs = [
  { id: 'home', label: '小屋', icon: House }, 
  { id: 'plan', label: '计划', icon: Calendar }, 
  { id: 'food', label: '饮食', icon: Utensils }, 
  { id: 'move', label: '运动', icon: Footprints }, 
  { id: 'growth', label: '成长', icon: Sparkles }
] as const;

function readTab(): Tab {
  return tabs.find(t => t.id === window.location.hash.slice(1))?.id ?? 'home';
}

export function useTab() {
  const [tab, setTab] = useState<Tab>('home');
  useEffect(() => {
    function sync() { setTab(readTab()); }
    const id = requestAnimationFrame(sync); window.addEventListener('hashchange', sync);
    return () => { cancelAnimationFrame(id); window.removeEventListener('hashchange', sync); };
  }, []);
  function go(next: Tab) {
    if (next !== tab) { window.location.hash = next; setTab(next); window.scrollTo({ top: 0 }); }
  }
  return { tab, go };
}

export function Frame({ tab, go, children }: { tab: Tab; go: (t: Tab) => void; children: React.ReactNode }) {
  return <>
    <div className="top"><div className="top-inner"><button type="button" className="brand" onClick={() => go('home')} aria-label="FitMate 小屋"><span className="brand-icon"><Rabbit size={26} /></span><span><b>FitMate</b><small>宠物健身搭子</small></span></button><span className="top-note"><Sprout size={14} /> 慢慢来，也很好</span></div></div>
    <main>{children}</main>
    <nav className="dock" aria-label="主导航">{tabs.map(t => <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}><t.icon size={19} />{t.label}</button>)}</nav>
  </>;
}

function subscribeDay(fn: () => void) {
  const id = window.setInterval(fn, 10000);
  document.addEventListener('visibilitychange', fn);
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', fn); };
}

const noDay = () => '';
const defaultBubble = '今天也一起，慢慢变好吧！';
const sleepBubble = '呼……一起充充电吧。';
const idle: Pose = { motion: 'idle', tick: 0 };
const sleepingPose: Pose = { motion: 'sleep', tick: 0 };
type Feedback = { text: string; pet: boolean; undo?: () => void };

function awardText(gained: number, level?: number) {
  return (gained ? ` · +${gained} XP` : '') + (level ? ` · 升到 Lv. ${level}！` : '');
}

export function Shell() {
  const companions=useCompanions();
  const { tab, go } = useTab();
  const { save, notice } = useSyncExternalStore(repository.subscribe, repository.read, repository.serverSnapshot);
  const localDay = useSyncExternalStore(subscribeDay, dayKey, noDay);
  const today = companions.state?companionDay():localDay;
  const [scene, setScene] = useState<{ pose: Pose; bubble: string }>();
  const [feedback, setFeedback] = useState<Feedback>();
  const sequence = useRef(0);
  const playTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => { clearTimeout(playTimer.current); clearTimeout(feedbackTimer.current); }, []);

  const pet = petProfile(save.pet);
  const xp = progress(save);

  // ============ 计算 AI 聊天需要的上下文数据 ============
  const todayFoods = save.foods.filter(f => f.day === today);
  const todayExercises = save.exercises.filter(e => e.day === today);
  const kcalIn = todayFoods.reduce((sum, f) => sum + f.kcal, 0);
  const kcalOut = todayExercises.reduce((sum, e) => sum + (e.kcal || 0), 0);
  const foodText = todayFoods.length > 0 ? todayFoods.map(f => `${f.name}(${f.kcal}千卡)`).join('、') : '暂无记录';
  const moveText = todayExercises.length > 0 ? todayExercises.map(e => `${e.activity}(${e.minutes}分钟)`).join('、') : '暂无记录';
  // =======================================================

  const pose = scene?.pose ?? (save.sleeping ? sleepingPose : idle);
  const bubble = (scene?.bubble ?? (save.sleeping ? sleepBubble : defaultBubble)).replaceAll('糯米', pet.name);
  const date = today ? new Date(today + 'T12:00:00') : undefined;
  const dayLabel = date ? new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(date) : '今天';

  function show(text: string, pet = false, undo?: () => void) {
    clearTimeout(feedbackTimer.current);
    setFeedback({ text, pet, undo });
    feedbackTimer.current = setTimeout(() => setFeedback(undefined), pet || undo ? 6800 : 3300);
  }

  function play(motion: Motion, text: string, level?: number) {
    clearTimeout(playTimer.current);
    const set = (m: Motion, b: string) => setScene({ pose: { motion: m, tick: ++sequence.current }, bubble: b });
    function settle() { setScene(undefined); }
    function celebrate() {
      set('celebrate', `好耶！糯米升到 Lv. ${level} 啦！`);
      playTimer.current = setTimeout(settle, 2500);
    }
    if (level && motion !== 'eat') { celebrate(); return; }
    set(motion, text);
    if (motion === 'sleep') return;
    playTimer.current = setTimeout(level ? celebrate : settle, motion === 'eat' ? 2520 : 2300);
  }

  function act(action: Motion) {
    const latest = repository.read().save;
    if (action === 'sleep') {
      const sleep = !latest.sleeping;
      repository.write({ ...latest, sleeping: sleep });
      play(sleep ? 'sleep' : 'idle', sleep ? sleepBubble : '早呀，糯米醒来啦！');
      return;
    }

    const at = Date.now();
    const result = award({ ...latest, sleeping: false }, 'care', today||dayKey(new Date(at)), at);
    repository.write(result.save);
    const level = result.leveled ? progress(result.save).level : undefined;

    const textMap: Record<string, string> = {
      eat: latest.outfit === 'headband' ? '吃饱了才有力气举铁！' : '咔嚓咔嚓，胡萝卜好甜！',
      jump: '看糯米跳一个！',
      pet: '嘿嘿，糯米喜欢你的摸摸。',
      dance: '啦啦啦~ 跟着我一起扭一扭！',
      spin: '呜呜呜，转得我头都晕啦~',
      tickle: '咯咯咯...别挠了，好痒呀！',
      sleep: '呼……一起充充电吧。'
    };
    const text = textMap[action] || '糯米很开心！';
    
    play(action, text, level); 
    if (result.gained) show('糯米收到陪伴啦' + awardText(result.gained, level));
  }

  function stamp(customDay?: string) {
    const now = new Date();
    return { id: crypto.randomUUID(), day: customDay || today || dayKey(now), at: now.getTime() };
  }

  function apply(result: Mutation, id: string | undefined, motion: Motion, message: string, reply: string) {
    if ('error' in result) return result.error;
    repository.write(result.save);
    const level = result.leveled ? progress(result.save).level : undefined;
    if (!id) play(motion, reply, level);
    show((id ? '修改已保存' : message) + awardText(result.gained, level), !id);
  }

  // 👇 核心修复：补全了 id 参数，并补齐了 5 个参数
  function saveFood(input: FoodInput, id?: string, customDay?: string) {
    return apply(putFood(repository.read().save, input, stamp(customDay), id), id, 'eat', '饮食已记录', '你已经记录了一餐');
  }
  
  // 👇 核心修复：补全了 id 参数，并补齐了 5 个参数
  function saveMove(input: ExerciseInput, id?: string, customDay?: string) {
    const rest = input.activity === '休息日';
    return apply(putExercise(repository.read().save, input, stamp(customDay), id), id, rest ? 'sleep' : 'celebrate', '运动已记录', '你已经记录了一次运动');
  }

  function remove(type: 'foods' | 'exercises', id: string) {
    const latest = repository.read().save;
    const food = type === 'foods' ? latest.foods.find(r => r.id === id) : undefined;
    const exercise = type === 'exercises' ? latest.exercises.find(r => r.id === id) : undefined;
    if (!food && !exercise) return;
    repository.write({ ...latest, [type]: latest[type].filter(r => r.id !== id) });
    show('记录已删除', false, () => {
      const current = repository.read().save;
      const byTime = (a: { at: number }, b: { at: number }) => a.at - b.at;
      if (food && !current.foods.some(r => r.id === id)) repository.write({ ...current, foods: [...current.foods, food].sort(byTime) });
      if (exercise && !current.exercises.some(r => r.id === id)) {
        if (exercise.activity === '休息日' && current.exercises.some(r => r.day === exercise.day && r.activity === '休息日')) return show('这一天已有休息记录');
        repository.write({ ...current, exercises: [...current.exercises, exercise].sort(byTime) });
      }
      show('记录已恢复');
    });
  }

  function dress(outfit: Outfit) {
    const latest = repository.read().save;
    if (!canWear(latest, outfit) || latest.outfit === outfit) return;
    repository.write({ ...latest, outfit });
    show('已换装，回小屋看看糯米吧！');
  }

  return (
    <PetContext.Provider value={pet}><div data-theme={pet.type}><Frame tab={tab} go={go}>
      <DemoSwitcher/>
      {notice && <p className="notice" role="alert">{notice}</p>}
      
      {tab === 'home' && <Home go={go} pose={pose} outfit={save.outfit} sleeping={save.sleeping} bubble={bubble} xp={xp} foodDone={hasReward(save.awards, 'food', today)} moveDone={hasReward(save.awards, 'exercise', today)} careDone={hasReward(save.awards, 'care', today)} dayLabel={dayLabel} onAction={act} save={save}
        petPicker={<PetPicker onSave={(type, name) => {
          repository.write({...repository.read().save, pet:{type,name}});
          clearTimeout(playTimer.current);
          setScene(undefined);
        }} />}
      />}
      
      {tab === 'food' && <FoodPage key={companions.state?.me.id??'personal'} foods={save.foods} today={today} onSave={saveFood} onDelete={id => remove('foods', id)} />}
      
      {tab === 'move' && <ExercisePage key={companions.state?.me.id??'personal'} exercises={save.exercises} today={today} onSave={saveMove} onDelete={id => remove('exercises', id)} />}
      
      {tab === 'plan' && <PlanPage />}
      
      {tab === 'growth' && <Growth key={companions.state?.me.id??'personal'} xp={xp} save={save} onOutfit={dress} />}

      {feedback && (
        <div className="feedback">
          {feedback.pet && tab !== 'home' && <div className="mini-reaction" aria-hidden="true"><PetStage pose={pose} outfit={save.outfit} bubble={bubble} compact /></div>}
          <div className="toast">
            <Check size={15} />
            <span role="status">{feedback.text}</span>
            {feedback.pet && tab !== 'home' && <button type="button" onClick={() => go('home')}>看糯米 <ChevronRight size={13} /></button>}
            {feedback.undo && <button type="button" onClick={feedback.undo}>撤销删除</button>}
            <button type="button" aria-label="关闭提示" onClick={() => setFeedback(undefined)}><X size={15} /></button>
          </div>
        </div>
      )}

      <ChatBox context={{ foodText, moveText, kcalIn, kcalOut }} />
    </Frame></div></PetContext.Provider>
  );
}
