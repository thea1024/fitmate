'use client';
// @ts-nocheck
import { useState, type FormEvent } from 'react';
import { Bike, CalendarDays, Dumbbell, Footprints, Heart, Moon, Pencil, Plus, Trash2, Utensils, Zap } from 'lucide-react';
import { activities, meals, type Activity, type Exercise, type ExerciseInput, type Food, type FoodInput, type Meal, type Nutrition } from '@/lib/types';
import { Empty, Heading, IconTile, SectionTitle } from './ui';
import { FoodPhoto } from './food-photo';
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
// (此处保留你原有的 FoodPage，代码未改动，直接复制即可)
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

  const day = date || today;
  const visible = foods.filter(f => f.day === day).toReversed();
  const total = visible.reduce((sum, f) => sum + f.kcal, 0);
  const macros = visible.reduce((sum, f) => ({ protein: f.nutrition?.protein == null ? sum.protein : (sum.protein ?? 0) + f.nutrition.protein, carbs: f.nutrition?.carbs == null ? sum.carbs : (sum.carbs ?? 0) + f.nutrition.carbs, fat: f.nutrition?.fat == null ? sum.fat : (sum.fat ?? 0) + f.nutrition.fat }), {} as Nutrition);
  const totals = nutritionLabel(Object.fromEntries(Object.entries(macros).filter(([, v]) => v !== undefined).map(([k, v]) => [k, Math.round(v * 10) / 10])));

  function reset() { setEdit(undefined); setName(''); setWeight(''); setMeal('早餐'); setKcal(''); setNutrition(undefined); }
  function begin(f: Food) { setEdit(f.id); setName(f.name); setMeal(f.meal); setKcal(String(f.kcal)); setNutrition(f.nutrition); setEstimated(!!f.estimated); setReview(false); setError(''); setPhotoKey(k => k + 1); setWeight(f.weight || ''); document.getElementById('food-name')?.focus(); }
  function submit(e: FormEvent) {
    e.preventDefault();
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
              <button type="button" onClick={async () => {
                if (!name || !weight) return alert('请先填写食物名称和重量！');
                try { const res = await fetch('/api/nutrition', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, weight }) }); const data = await res.json(); if (data.kcal) setKcal(String(data.kcal)); else alert('计算失败：' + (data.error || '未知错误')); } catch (err) { alert('网络请求失败'); }
              }} style={{ whiteSpace: 'nowrap', padding: '0 16px', cursor: 'pointer', backgroundColor: '#fce7f3', color: '#be185d', border: 'none', borderRadius: '8px' }}>⚡ 自动算</button></div>
            </label>
          </div>
          <FoodPhoto key={photoKey} onEstimate={(results: any) => {
            if (!results || results.length === 0) return;
            if (results.length === 1) { setName(results[0].name); setKcal(String(results[0].kcal)); setWeight(String(results[0].estimatedWeight || '')); return; }
            const confirmAdd = window.confirm(`识别到 ${results.length} 道菜：\n${results.map((r: any) => r.name).join('、')}\n是否一键全部添加？`);
            if (confirmAdd) { results.forEach((item: any) => { onSave({ name: item.name, weight: String(item.estimatedWeight || ''), meal: meal, kcal: Number(item.kcal), nutrition: item.nutrition, estimated: true }, undefined, day); }); alert('菜品已成功一键添加！'); setPhotoKey(k => k + 1); reset(); }
          }} />
          {review && <label className="review"><input type="checkbox" checked={false} onChange={() => { setReview(false); setError(''); }} /> 我已核对菜名、份量和热量；可按实际情况修改。</label>}
          {estimated && <p className="field-hint">照片无法确定份量、用油和配方，热量和营养仅为粗略估计。{nutritionLabel(nutrition)}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-actions"><button type="submit" className="primary"><Plus size={17} />{edit ? '保存修改' : '保存饮食'}</button>{edit && <button type="button" className="secondary" onClick={reset}>取消修改</button>}</div>
        </form>
      </section>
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
  const [equipImage, setEquipImage] = useState<string>('');
  const [equipBusy, setEquipBusy] = useState(false);
  const [equipResult, setEquipResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [date, setDate] = useState<string>();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ExerciseCategory>('全部');

  const rest = activity === '休息日';
  const day = date || today;
  const visible = exercises.filter(r => r.day === day).toReversed();

  // 计算今日总消耗
  const totalKcal = visible.reduce((sum, r) => sum + (r.kcal || 0), 0);
  const totalMinutes = visible.reduce((sum, r) => sum + (r.minutes || 0), 0);

  function reset() { setEdit(undefined); setActivity('散步'); setMinutes(''); setWeight(''); setSets(''); setReps(''); setDistance(''); setError(''); }

  // 自主估算消耗热量的辅助函数
  function estimateKcal() {
    if (rest) return 0;
    let est = 0;
    if (selectedType === 'strength') {
      // 力量训练：每组大约消耗 8 千卡（粗略估计）
      const s = Number(sets) || 3;
      est = s * 8;
    } else {
      // 有氧运动：按分钟估算，跑步/单车等剧烈点，走路/瑜伽低一点
      let rate = 6;
      if (activity.includes('跑') || activity.includes('单车') || activity.includes('跳绳') || activity.includes('爬楼')) rate = 10;
      if (activity.includes('走') || activity.includes('瑜伽') || activity.includes('休息')) rate = 4;

      let m = Number(minutes);
      // 如果用户填了距离没填时间，粗略按配速换算（比如 1km ≈ 6分钟）
      if ((!m || m === 0) && Number(distance) > 0) {
        m = Number(distance) * 6;
      }
      // 如果用户既没填时间也没填距离，默认算他运动了 30 分钟
      if (!m || m === 0) m = 30;

      est = m * rate;
    }
    return Math.round(est);
  }

  function submit(e: FormEvent) {
    e.preventDefault();

    // 如果是力量训练，咱们不需要强制填时长
    if (selectedType === 'cardio' && !rest && !minutes && !distance) {
      return setError('请至少填写时长或距离');
    }

    const payload: any = {
      activity,
      minutes: rest ? 0 : (selectedType === 'cardio' ? Number(minutes) || (Number(distance) * 6) || 30 : 0),
      weight: selectedType === 'strength' ? Number(weight) || undefined : undefined,
      sets: selectedType === 'strength' ? Number(sets) || undefined : undefined,
      reps: selectedType === 'strength' ? Number(reps) || undefined : undefined,
      distance: selectedType === 'cardio' ? Number(distance) || undefined : undefined,
      kcal: estimateKcal(), // 自动计算消耗
    };

    const problem = onSave(payload, edit, day);
    if (problem) return setError(problem);
    reset();
  }

  return <>
    <Heading label="MOVE AT YOUR PACE" title="运动打卡" subtitle="散步、伸展、认真休息，都可以是照顾自己的方式。" />
    <div className="content-grid">
      <section className="card panel"><SectionTitle title={edit ? '修改记录' : '今天怎么动？'} detail="找一个适合你今天节奏的选项。"><IconTile tone="green"><Footprints size={20} /></IconTile></SectionTitle>
        <form className="form" onSubmit={submit}>
          <fieldset className="field-wrap">
            <legend>运动类型</legend>
                        {/* 器械识别区域 */}
            <div style={{ border: '1px dashed #ccc', borderRadius: '8px', padding: '12px', marginBottom: '16px', backgroundColor: '#fafafa' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <strong style={{ fontSize: '14px' }}>📷 器械识别</strong>
                <span style={{ fontSize: '12px', color: '#888' }}>拍照帮你认器械、讲用法</span>
              </div>
              <input 
                type="file" 
                accept="image/*" 
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onloadend = () => setEquipImage(reader.result as string);
                  reader.readAsDataURL(file);
                }} 
              />
              
              {equipImage && (
                <div style={{ marginTop: '8px' }}>
                  <img src={equipImage} alt="器械预览" style={{ height: '80px', borderRadius: '4px', objectFit: 'cover' }} />
                  <button 
                    type="button"
                    disabled={equipBusy}
                    onClick={async () => {
                      setEquipBusy(true); setEquipResult(null);
                      try {
                        const res = await fetch('/api/equipment', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ image: equipImage })
                        });
                        const data = await res.json();
                        if (data.error) alert(data.error);
                        else setEquipResult(data);
                      } catch (err) {
                        alert('识别请求失败');
                      } finally {
                        setEquipBusy(false);
                      }
                    }}
                    style={{ marginLeft: '12px', padding: '4px 12px', cursor: 'pointer' }}
                  >
                    {equipBusy ? 'AI思考中...' : '开始识别'}
                  </button>
                </div>
              )}

              {equipResult && (
                <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#fff', border: '1px solid #eee', borderRadius: '8px' }}>
                  <h4 style={{ margin: '0 0 8px 0', color: '#be185d' }}>{equipResult.name}</h4>
                  <p style={{ margin: '4px 0', fontSize: '13px' }}><strong>目标肌群：</strong>{equipResult.target}</p>
                  <p style={{ margin: '4px 0', fontSize: '13px' }}><strong>使用方法：</strong>{equipResult.usage}</p>
                  <p style={{ margin: '4px 0', fontSize: '13px', color: '#d97706' }}><strong>💡 提示：</strong>{equipResult.tips}</p>
                                    <button 
                    type="button"
                    onClick={() => {
                      setSearch(equipResult.name);
                      
                      // 👇 新增：自动从动作库匹配类型
                      const matched = gymExercises.find(e => equipResult.name.includes(e.name) || e.name.includes(equipResult.name));
                      if (matched) {
                        setActivity(matched.name as any);
                        setSelectedType(matched.type);
                      } else {
                        // 如果动作库没找到（比如AI识别出了新名字），默认当作力量训练
                        setActivity(equipResult.name as any);
                        setSelectedType('strength');
                      }
                      
                      setEquipImage(''); 
                      setEquipResult(null);
                    }}
                    style={{ marginTop: '8px', padding: '4px 12px', backgroundColor: '#fce7f3', color: '#be185d', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    填入搜索框
                  </button>
                </div>
              )}
            </div>

            <div style={{ marginBottom: '16px' }}>
              <input placeholder="搜索动作，如卧推、深蹲" value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #ddd' }} />
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', overflowX: 'auto' }}>
              {['全部', '胸', '背', '肩', '手臂', '腿', '臀', '核心', '有氧'].map(cat => (
                <button key={cat} type="button" onClick={() => setCategory(cat as ExerciseCategory)} style={{ padding: '4px 12px', borderRadius: '16px', whiteSpace: 'nowrap', backgroundColor: category === cat ? '#fce7f3' : '#f5f5f5', color: category === cat ? '#be185d' : '#666', border: 'none', cursor: 'pointer' }}>{cat}</button>
              ))}
            </div>

            <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #eee', borderRadius: '8px', marginBottom: '16px' }}>
              {gymExercises
                .filter(e => (category === '全部' || e.category === category) && e.name.includes(search))
                .map(item => (
                  <div key={item.id} onClick={() => { setActivity(item.name as any); setSelectedType(item.type); setError(''); }} style={{ padding: '12px', borderBottom: '1px solid #eee', cursor: 'pointer', backgroundColor: activity === item.name ? '#fdf2f8' : 'transparent' }}>
                    <strong>{item.name}</strong> <span style={{ fontSize: '12px', color: '#888' }}>({item.category})</span>
                  </div>
                ))}
            </div>
          </fieldset>

          {rest ? (
            <p className="soft-note">休息日无需填时长，也可以获得今天的活动经验。</p>
          ) : selectedType === 'strength' ? (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <label className="field" style={{ flex: 1 }}>重量 (kg)<input type="number" placeholder="20" value={weight} onChange={e => setWeight(e.target.value)} /></label>
              <label className="field" style={{ flex: 1 }}>组数<input type="number" placeholder="4" value={sets} onChange={e => setSets(e.target.value)} /></label>
              <label className="field" style={{ flex: 1 }}>次数<input type="number" placeholder="12" value={reps} onChange={e => setReps(e.target.value)} /></label>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <label className="field" style={{ flex: 1 }}>时长 (分钟)<input type="number" placeholder="30" value={minutes} onChange={e => setMinutes(e.target.value)} /></label>
              <label className="field" style={{ flex: 1 }}>距离 (km)<input type="number" step="0.1" placeholder="选填" value={distance} onChange={e => setDistance(e.target.value)} /></label>
            </div>
          )}

          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-actions">
            <button className="primary" type="submit"><Plus size={17} />{edit ? '保存修改' : rest ? '记录休息日' : '完成打卡'}</button>
            {edit && <button type="button" className="secondary" onClick={reset}>取消修改</button>}
          </div>
        </form>
      </section>

      <section className="card panel">
        <SectionTitle title={day === today ? '今日活动' : '活动记录'} detail={`${visible.length} 条 · ${totalMinutes} 分钟 · 消耗 ${totalKcal} 千卡`} />
        <DayFilter days={exercises.map(r => r.day)} today={today} day={day} onDay={setDate} />
        {visible.length === 0 ? (
          <Empty icon={<Footprints size={20} />} title="今天的故事还没写下" description="记一次运动，或告诉糯米今天是休息日。" />
        ) : (
          <ul className="record-list">
            {visible.map(r => {
              const Icon = activityIcons[activities.indexOf(r.activity)] || Dumbbell;
              return (
                <li className="record" key={r.id}>
                  <IconTile tone={r.activity === '休息日' ? 'lilac' : 'green'}><Icon size={15} /></IconTile>
                  <span className="record-name">
                    <strong>{r.activity}</strong>
                    <small>
                      {time(r.at)}
                      {r.activity !== '休息日' && (
                        <>
                          {r.weight ? ` · ${r.weight}kg` : ''}
                          {r.sets ? ` · ${r.sets}组` : ''}
                          {r.reps ? ` · ${r.reps}次` : ''}
                          {r.distance ? ` · ${r.distance}km` : ''}
                          {r.minutes ? ` · ${r.minutes}分钟` : ''}
                          {r.kcal ? ` · 🔥${r.kcal}千卡` : ''}
                        </>
                      )}
                    </small>
                  </span>
                  <Controls
                    name={r.activity}
                    onEdit={() => {
                      setEdit(r.id); setActivity(r.activity);
                      setMinutes(r.minutes ? String(r.minutes) : '');
                      setWeight(r.weight ? String(r.weight) : '');
                      setSets(r.sets ? String(r.sets) : '');
                      setReps(r.reps ? String(r.reps) : '');
                      setDistance(r.distance ? String(r.distance) : '');
                      const matchedEx = gymExercises.find(e => e.name === r.activity);
                      if (matchedEx) setSelectedType(matchedEx.type);
                      setError('');
                    }}
                    onDelete={() => { onDelete(r.id); if (edit === r.id) reset(); }}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  </>;
}