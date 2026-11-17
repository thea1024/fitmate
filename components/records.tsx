// @ts-nocheck
'use client';
import { useState, type FormEvent } from 'react';
import { Bike, CalendarDays, Dumbbell, Footprints, Heart, Moon, Pencil, Plus, Trash2, Utensils, Zap } from 'lucide-react';
import { activities, meals, type Activity, type Exercise, type ExerciseInput, type Food, type FoodInput, type Meal, type Nutrition } from '@/lib/types';
import { Empty, Heading, IconTile, SectionTitle } from './ui';
import { FoodPhoto } from './food-photo';
import { useAiStatus } from './use-ai-status';
import {EquipmentEntry} from './equipment-entry';
import { gymExercises, type ExerciseCategory } from '@/lib/exercises';

type Mutate<T> = (input: T, id?: string, day?: string) => string | undefined;
type Common = { today: string; onDelete: (id: string) => void };
const time = (at: number) => new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' }).format(at);

function Controls({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return <div className="record-controls">{confirm ? <><button type="button" className="secondary" onClick={() => setConfirm(false)}>取消</button><button type="button" className="primary" onClick={onDelete}>确认删除</button></> : <>
    <button type="button" className="icon-button" aria-label={'编辑' + name} onClick={onEdit}><Pencil size={15} /></button><button type="button" className="icon-button" aria-label={'删除' + name} onClick={() => setConfirm(true)}><Trash2 size={15} /></button></>}</div>;
}

function DayFilter({ days, today, day, onDay }: { days: string[]; today: string; day: string; onDay: (s: string) => void }) {
  return (
    <label className="day-filter" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <CalendarDays size={14} /> 查看日期
      <input type="date" value={day} max={today} onChange={(e) => onDay(e.target.value)} style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 'inherit', color: 'inherit', cursor: 'pointer', fontFamily: 'inherit' }} />
    </label>
  );
}

function nutritionLabel(n?: Nutrition) {
  if (!n) return '';
  return [n.protein == null ? '' : `蛋白质 ${n.protein} g`, n.carbs == null ? '' : `碳水 ${n.carbs} g`, n.fat == null ? '' : `脂肪 ${n.fat} g`].filter(Boolean).join(' · ');
}

// ======================= 饮食模块 =======================
export function FoodPage({ foods, today, onSave, onDelete }: { foods: Food[]; onSave: Mutate<FoodInput> } & Common) {
  const [edit, setEdit] = useState<string>();
  const [name, setName] = useState('');
  const [meal, setMeal] = useState<Meal>('早餐');
  const [kcal, setKcal] = useState('');
  const [weight, setWeight] = useState('');
  const [nutrition, setNutrition] = useState<Nutrition>();
  const [estimated, setEstimated] = useState(false);
  const [review, setReview] = useState(false);
  const [error, setError] = useState('');
  const [date, setDate] = useState<string>();
  const [photoKey, setPhotoKey] = useState(0);
  const [estimating, setEstimating] = useState(false);
  const ai = useAiStatus('/api/food');
  
  const day = date || today;
  const visible = foods.filter(f => f.day === day).toReversed();
  const total = visible.reduce((sum, f) => sum + f.kcal, 0);
  
  const macros = visible.reduce((sum, f) => ({
    protein: f.nutrition?.protein == null ? sum.protein : (sum.protein ?? 0) + f.nutrition.protein,
    carbs: f.nutrition?.carbs == null ? sum.carbs : (sum.carbs ?? 0) + f.nutrition.carbs,
    fat: f.nutrition?.fat == null ? sum.fat : (sum.fat ?? 0) + f.nutrition.fat,
  }), {} as Nutrition);
  const totals = nutritionLabel(Object.fromEntries(Object.entries(macros).filter(([, v]) => v !== undefined).map(([k, v]) => [k, Math.round(v * 10) / 10])));

  function reset() {
    setEdit(undefined); setName(''); setWeight(''); setMeal('早餐'); setKcal(''); setNutrition(undefined);
    setEstimated(false); setReview(false); setError('');
  }

  function begin(f: Food) { 
    setEdit(f.id); setName(f.name); setMeal(f.meal); setKcal(String(f.kcal)); 
    setNutrition(f.nutrition); setEstimated(!!f.estimated); setReview(false); 
    setError(''); setPhotoKey(k => k + 1); setWeight(f.weight || ''); 
    document.getElementById('food-name')?.focus(); 
  }

  async function estimateNutrition() {
    if (!ai?.enabled || estimating) return;
    if (!name.trim() || !Number.isFinite(Number(weight)) || Number(weight) <= 0) {
      setError('请先填写食物名称和重量。');
      return;
    }
    setError('');
    setEstimating(true);
    try {
      const response = await fetch('/api/nutrition', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name,weight}),
      });
      const result = await response.json();
      if (response.ok && typeof result.kcal === 'number') {
        setKcal(String(result.kcal));
        setEstimated(true);
      } else {
        setError(result.error || '暂未得到热量估计，可以手动填写。');
      }
    } catch {
      setError('请求未能连接 FitMate，可以手动填写热量。');
    } finally {
      setEstimating(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (estimating) return;
    if (!kcal.trim()) return setError('请输入热量。');
    if (review) return setError('请先核对照片识别结果。');
    const problem = onSave({ name, weight, meal, kcal: Number(kcal), nutrition, estimated }, edit, day);
    if (problem) return setError(problem);
    reset();
  }

  return <>
    <Heading label="FOOD DIARY" title="饮食日记" subtitle="记下吃过的好滋味。热量仅供记录，吃得少不会多拿奖励。" />
    <div className="content-grid">
      <section className="card panel"><SectionTitle title={edit ? '修改饮食' : '添加一餐'} detail="手动填写，或用已配置的视觉服务生成草稿。"><IconTile><Utensils size={19} /></IconTile></SectionTitle>
        <form className="form" onSubmit={submit}>
          <label className="field">食物名称<input id="food-name" placeholder="例如：番茄鸡蛋面" maxLength={80} value={name} onChange={e => { setName(e.target.value); if (nutrition) { setNutrition(undefined); setEstimated(true); } }} required /></label>
          <label className="field">重量 (克)<input type="number" placeholder="例如：200" value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
          <div className="fields-2">
            <label className="field">餐次<select value={meal} onChange={(e) => setMeal(e.target.value as Meal)}><option value="早餐">早餐</option><option value="午餐">午餐</option><option value="晚餐">晚餐</option><option value="加餐">加餐</option></select></label>
            <label className="field">热量（千卡）<div style={{ display: 'flex', gap: '8px' }}><input type="number" inputMode="numeric" placeholder="例如：450" value={kcal} onChange={e => setKcal(e.target.value)} />
              <button type="button" className="secondary" onClick={estimateNutrition}
                disabled={!ai?.enabled || estimating} style={{whiteSpace:'nowrap'}}>
                {estimating ? '估算中…' : '⚡ 自动算'}</button></div>
            </label>
          </div>
          <FoodPhoto key={photoKey} ai={ai} onEstimate={(results: any) => {
            if (!results || results.length === 0) return;
            if (results.length === 1) {
              const estimate = results[0];
              setName(estimate.name);
              setKcal(String(estimate.kcal));
              setWeight(String(estimate.estimatedWeight ?? ''));
              setNutrition(estimate.nutrition);
              setEstimated(true);
              setReview(true);
              setError('');
              return;
            }
            const confirmAdd = window.confirm(`识别到 ${results.length} 道菜：\n${results.map((r: any) => r.name).join('、')}\n是否一键全部添加？`);
            if (confirmAdd) { results.forEach((item: any) => { onSave({ name: item.name, weight: String(item.estimatedWeight || ''), meal: meal, kcal: Number(item.kcal), nutrition: item.nutrition, estimated: true }, undefined, day); }); alert('菜品已成功一键添加！'); setPhotoKey(k => k + 1); reset(); }
          }} />
          {review && <label className="review"><input type="checkbox" checked={false} onChange={() => { setReview(false); setError(''); }} /> 我已核对菜名、份量和热量，可以按实际情况修改。</label>}
          {estimated && <p className="field-hint">热量和营养仅为粗略估计，请根据实际份量、用油和配方核对。{nutritionLabel(nutrition)}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-actions"><button type="submit" className="primary" disabled={estimating}><Plus size={17} />{edit ? '保存修改' : '保存饮食'}</button>{edit && <button type="button" className="secondary" onClick={reset}>取消修改</button>}</div>
        </form></section>
      <section className="card panel"><SectionTitle title={day === today ? '今日饮食' : '饮食记录'} detail={`${visible.length} 条 · 记录的热量仅作参考`} />
        <DayFilter days={foods.map(f => f.day)} today={today} day={day} onDay={setDate} />
        <div className="totals"><strong>{total.toLocaleString('zh-CN')}</strong> 千卡 <small>{totals ? '部分记录的估算营养：' + totals : '暂无营养估计。'}</small></div>
        {visible.length === 0 ? <Empty icon={<Utensils size={20} />} title="这一页还是空白" description="记下第一餐，糯米也会陪你吃一口。" /> : <ul className="record-list">{visible.map(f => <li className="record" key={f.id}><IconTile><Utensils size={15} /></IconTile><span className="record-name"><strong>{f.name}</strong><small>{f.meal} · {time(f.at)} · {f.estimated ? '约 ' : ''}{f.kcal} 千卡{f.estimated ? '（估计）' : ''}</small>{f.nutrition && <small>{nutritionLabel(f.nutrition)}</small>}</span><Controls name={f.name} onEdit={() => begin(f)} onDelete={() => { onDelete(f.id); if (edit === f.id) reset(); }} /></li>)}</ul>}
      </section>
    </div>
  </>;
}


// ======================= 运动模块 =======================
const activityIcons = [Footprints, Zap, Dumbbell, Heart, Bike, Moon];

export function ExercisePage({ exercises, today, onSave, onDelete }: { exercises: Exercise[]; onSave: Mutate<ExerciseInput> } & Common) {
  const [edit, setEdit] = useState<string>();
  const [activity, setActivity] = useState<Activity>('散步');
  const [minutes, setMinutes] = useState('');
  const [selectedType, setSelectedType] = useState<'strength' | 'cardio'>('cardio');
  const [weight, setWeight] = useState('');
  const [sets, setSets] = useState('');
  const [reps, setReps] = useState('');
  const [distance, setDistance] = useState('');
  
  const [error, setError] = useState('');
  const [date, setDate] = useState<string>();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ExerciseCategory>('全部');

  const rest = activity === '休息日';
  const day = date || today;
  const visible = exercises.filter(r => r.day === day).toReversed();
  
  const totalKcal = visible.reduce((sum, r) => sum + (r.kcal || 0), 0);
  const totalMinutes = visible.reduce((sum, r) => sum + (r.minutes || 0), 0);

  function reset() { setEdit(undefined); setActivity('散步'); setMinutes(''); setWeight(''); setSets(''); setReps(''); setDistance(''); setError(''); }

  function estimateKcal() {
    if (rest) return 0;
    let est = 0;
    if (selectedType === 'strength') {
      const s = Number(sets) || 3;
      est = s * 8;
    } else {
      let rate = 6; 
      if (activity.includes('跑') || activity.includes('单车') || activity.includes('跳绳') || activity.includes('爬楼')) rate = 10;
      if (activity.includes('走') || activity.includes('瑜伽') || activity.includes('休息')) rate = 4;
      let m = Number(minutes);
      if ((!m || m === 0) && Number(distance) > 0) m = Number(distance) * 6;
      if (!m || m === 0) m = 30; 
      est = m * rate;
    }
    return Math.round(est);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (selectedType === 'cardio' && !rest && !minutes && !distance) return setError('请至少填写时长或距离');
    const payload: ExerciseInput = {
      activity, 
      minutes: rest ? 0 : (selectedType === 'cardio' ? Number(minutes) || Math.round(Number(distance) * 6) || 30 : 0),
      weight: selectedType === 'strength' ? Number(weight) || undefined : undefined,
      sets: selectedType === 'strength' ? Number(sets) || undefined : undefined,
      reps: selectedType === 'strength' ? Number(reps) || undefined : undefined,
      distance: selectedType === 'cardio' ? Number(distance) || undefined : undefined,
      kcal: estimateKcal(), 
    };
    const problem = onSave(payload, edit, day);
    if (problem) return setError(problem);
    reset();
  }

  return <>
    <Heading label="MOVE AT YOUR PACE" title="运动打卡" subtitle="散步、伸展、认真休息，都可以是照顾自己的方式。" />
    <div className="content-grid exercise-layout">
      <section className="card panel exercise-editor"><SectionTitle title={edit ? '修改记录' : '今天怎么动？'} detail="找一个适合你今天节奏的选项。"><IconTile tone="green"><Footprints size={20} /></IconTile></SectionTitle>
        <form className="form" onSubmit={submit}>
          <fieldset className="field-wrap">
            <legend>运动类型</legend>
            <div style={{ marginBottom: '16px' }}><input placeholder="搜索动作，如卧推、深蹲" value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #ddd' }} /></div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', overflowX: 'auto' }}>{['全部', '胸', '背', '腿', '核心', '有氧'].map(cat => (<button key={cat} type="button" onClick={() => setCategory(cat as ExerciseCategory)} style={{ padding: '4px 12px', borderRadius: '16px', whiteSpace: 'nowrap', backgroundColor: category === cat ? '#fce7f3' : '#f5f5f5', color: category === cat ? '#be185d' : '#666', border: 'none', cursor: 'pointer' }}>{cat}</button>))}</div>
            <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #eee', borderRadius: '8px', marginBottom: '16px' }}>{gymExercises.filter(e => (category === '全部' || e.category === category) && e.name.includes(search)).map(item => (<div key={item.id} onClick={() => { setActivity(item.name); setSelectedType(item.type); setError(''); }} style={{ padding: '12px', borderBottom: '1px solid #eee', cursor: 'pointer', backgroundColor: activity === item.name ? '#fdf2f8' : 'transparent' }}><strong>{item.name}</strong> <span style={{ fontSize: '12px', color: '#888' }}>({item.category})</span></div>))}</div>
          </fieldset>
          {rest ? <p className="soft-note">休息日无需填时长，也可以获得今天的活动经验。</p> : selectedType === 'strength' ? (<div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}><label className="field" style={{ flex: 1 }}>重量 (kg)<input type="number" placeholder="20" value={weight} onChange={e => setWeight(e.target.value)} /></label><label className="field" style={{ flex: 1 }}>组数<input type="number" placeholder="4" value={sets} onChange={e => setSets(e.target.value)} /></label><label className="field" style={{ flex: 1 }}>次数<input type="number" placeholder="12" value={reps} onChange={e => setReps(e.target.value)} /></label></div>) : (<div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}><label className="field" style={{ flex: 1 }}>时长 (分钟)<input type="number" placeholder="30" value={minutes} onChange={e => setMinutes(e.target.value)} /></label><label className="field" style={{ flex: 1 }}>距离 (km)<input type="number" step="0.1" placeholder="选填" value={distance} onChange={e => setDistance(e.target.value)} /></label></div>)}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-actions"><button className="primary" type="submit"><Plus size={17} />{edit ? '保存修改' : rest ? '记录休息日' : '完成打卡'}</button>{edit && <button type="button" className="secondary" onClick={reset}>取消修改</button>}</div>
        </form>
      </section>
      <div className="stack activity-stack">
      <section className="card panel activity-history">
        <SectionTitle title={day === today ? '今日活动' : '活动记录'} detail={`${visible.length} 条 · ${totalMinutes} 分钟 · 消耗 ${totalKcal} 千卡`} />
        <DayFilter days={exercises.map(r => r.day)} today={today} day={day} onDay={setDate} />
        {visible.length === 0 ? (<Empty icon={<Footprints size={20} />} title="今天的故事还没写下" description="记一次运动，或告诉糯米今天是休息日。" />) : (
          <ul className="record-list">{visible.map(r => { const Icon = activityIcons[activities.indexOf(r.activity)] || Dumbbell; return (<li className="record" key={r.id}><IconTile tone={r.activity === '休息日' ? 'lilac' : 'green'}><Icon size={15} /></IconTile><span className="record-name"><strong>{r.activity}</strong><small>{time(r.at)}{r.equipment ? ` · 器械：${r.equipment}` : ''}{r.activity !== '休息日' && (<>{r.weight ? ` · ${r.weight}kg` : ''}{r.sets ? ` · ${r.sets}组` : ''}{r.reps ? ` · ${r.reps}次` : ''}{r.distance ? ` · ${r.distance}km` : ''}{r.minutes ? ` · ${r.minutes}分钟` : ''}{r.kcal ? ` · 🔥${r.kcal}千卡` : ''}</>)}</small></span><Controls name={r.activity} onEdit={() => { setEdit(r.id); setActivity(r.activity); setMinutes(r.minutes ? String(r.minutes) : ''); setWeight(r.weight ? String(r.weight) : ''); setSets(r.sets ? String(r.sets) : ''); setReps(r.reps ? String(r.reps) : ''); setDistance(r.distance ? String(r.distance) : ''); const matchedEx = gymExercises.find(e => e.name === r.activity); if (matchedEx) setSelectedType(matchedEx.type); setError(''); }} onDelete={() => { onDelete(r.id); if (edit === r.id) reset(); }} /></li>); })}</ul>
        )}
      </section>
      <EquipmentEntry onSave={entry => {
        if (!today) return '正在读取本机日期，请稍后再试。';
        const result = onSave(entry, undefined, today);
        if (!result) setDate(undefined);
        return result;
      }}/>
      </div>
    </div>
  </>;
}