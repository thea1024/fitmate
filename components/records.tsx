'use client';
import { useState, type FormEvent } from 'react';
import { Bike, CalendarDays, Dumbbell, Footprints, Heart, Moon, Pencil, Plus, Trash2, Utensils, Zap } from 'lucide-react';
import { activities, meals, type Activity, type Exercise, type ExerciseInput, type Food, type FoodInput, type Meal, type Nutrition } from '@/lib/types';
import { Empty, Heading, IconTile, SectionTitle } from './ui';
import { FoodPhoto } from './food-photo';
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
      <input
        type="date"
        value={day}
        max={today} // 限制不能选未来的日子
        onChange={(e) => onDay(e.target.value)}
        style={{
          border: 'none',
          background: 'transparent',
          outline: 'none',
          fontSize: 'inherit',
          color: 'inherit',
          cursor: 'pointer',
          fontFamily: 'inherit'
        }}
      />
    </label>
  );
}
function nutritionLabel(n?: Nutrition) {
  if (!n) return '';
  return [n.protein == null ? '' : `蛋白质 ${n.protein} g`, n.carbs == null ? '' : `碳水 ${n.carbs} g`, n.fat == null ? '' : `脂肪 ${n.fat} g`].filter(Boolean).join(' · ');
}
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
  const macros = visible.reduce((sum, f) => ({
    protein: f.nutrition?.protein == null ? sum.protein : (sum.protein ?? 0) + f.nutrition.protein,
    carbs: f.nutrition?.carbs == null ? sum.carbs : (sum.carbs ?? 0) + f.nutrition.carbs,
    fat: f.nutrition?.fat == null ? sum.fat : (sum.fat ?? 0) + f.nutrition.fat,
  }), {} as Nutrition);
  const totals = nutritionLabel(Object.fromEntries(Object.entries(macros).filter(([, v]) => v !== undefined).map(([k, v]) => [k, Math.round(v * 10) / 10])));
  function reset() {
    setEdit(undefined);
    setName('');
    setWeight('');
    setMeal('早餐');
    setKcal('');
    setNutrition(undefined);
  }
  function begin(f: Food) { setEdit(f.id); setName(f.name); setMeal(f.meal); setKcal(String(f.kcal)); setNutrition(f.nutrition); setEstimated(!!f.estimated); setReview(false); setError(''); setPhotoKey(k => k + 1); setWeight(f.weight || ''); document.getElementById('food-name')?.focus(); }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!kcal.trim()) return setError('请输入热量。');
    if (review) return setError('请先核对照片识别结果。');
    const problem = onSave({ name, weight, meal, kcal: Number(kcal), nutrition, estimated }, edit, day);
    if (problem) return setError(problem);
    //if (!edit) setDate(undefined);
    reset();
  }
  return <>
    <Heading label="FOOD DIARY" title="饮食日记" subtitle="记下吃过的好滋味。热量仅供记录，吃得少不会多拿奖励。" />
    <div className="content-grid">
      <section className="card panel"><SectionTitle title={edit ? '修改饮食' : '添加一餐'} detail="手动填写，或用已配置的视觉服务生成草稿。"><IconTile><Utensils size={19} /></IconTile></SectionTitle>
        <form className="form" onSubmit={submit}>
          <label className="field">食物名称<input id="food-name" placeholder="例如：番茄鸡蛋面" maxLength={80} value={name} onChange={e => { setName(e.target.value); if (nutrition) { setNutrition(undefined); setEstimated(true); } }} required /></label>
          <label className="field">
            重量 (克)
            <input
              type="number"
              placeholder="例如：200"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
          </label>
          <div className="fields-2">
            <label className="field">
              餐次
              <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
                <option value="早餐">早餐</option>
                <option value="午餐">午餐</option>
                <option value="晚餐">晚餐</option>
                <option value="加餐">加餐</option>
              </select>
            </label>

            <label className="field">
              热量（千卡）
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="例如：450"
                  value={kcal}
                  onChange={e => setKcal(e.target.value)}
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!name || !weight) return alert('请先填写食物名称和重量！');
                    try {
                      const res = await fetch('/api/nutrition', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, weight })
                      });
                      const data = await res.json();
                      if (data.kcal) {
                        setKcal(String(data.kcal));
                      } else {
                        alert('计算失败：' + (data.error || '未知错误'));
                      }
                    } catch (err) {
                      alert('网络请求失败，请检查控制台或 API Key');
                    }
                  }}
                  style={{ whiteSpace: 'nowrap', padding: '0 16px', cursor: 'pointer', backgroundColor: '#fce7f3', color: '#be185d', border: 'none', borderRadius: '8px' }}
                >
                  ⚡ 自动算
                </button>
              </div>
            </label>
          </div>
                    <FoodPhoto
            key={photoKey}
            onEstimate={(results: any) => {
              if (!results || results.length === 0) return;

              // 如果只有一个菜，直接填进表单
              if (results.length === 1) {
                setName(results[0].name);
                setKcal(String(results[0].kcal));
                setWeight(String(results[0].estimatedWeight || ''));
                return;
              }

              // 如果有多个菜，弹出确认框
              const confirmAdd = window.confirm(`识别到 ${results.length} 道菜：\n${results.map((r: any) => r.name).join('、')}\n是否一键全部添加？`);

              if (confirmAdd) {
                results.forEach((item: any) => {
                  // 循环调用底层保存函数
                  onSave({
                    name: item.name,
                    weight: String(item.estimatedWeight || ''),
                    meal: meal, // 当前选中的早/午/晚餐
                    kcal: Number(item.kcal),
                    nutrition: item.nutrition,
                    estimated: true
                  }, undefined, day); // 传入当前选择的日期
                });

                alert('菜品已成功一键添加！');
                setPhotoKey(k => k + 1); // 刷新照片组件
                reset(); // 清空表单
              }
            }}
          />
          {review && <label className="review"><input type="checkbox" checked={false} onChange={() => { setReview(false); setError(''); }} /> 我已核对菜名、份量和热量；可按实际情况修改。</label>}
          {estimated && <p className="field-hint">照片无法确定份量、用油和配方，热量和营养仅为粗略估计。{nutritionLabel(nutrition)}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-actions"><button type="submit" className="primary"><Plus size={17} />{edit ? '保存修改' : '保存饮食'}</button>{edit && <button type="button" className="secondary" onClick={reset}>取消修改</button>}</div>
        </form></section>
      <section className="card panel"><SectionTitle title={day === today ? '今日饮食' : '饮食记录'} detail={`${visible.length} 条 · 记录的热量仅作参考`} />
        <DayFilter days={foods.map(f => f.day)} today={today} day={day} onDay={setDate} />
        <div className="totals"><strong>{total.toLocaleString('zh-CN')}</strong> 千卡 <small>{totals ? '部分记录的估算营养：' + totals : '暂无营养估计；热量为你填写或核对的数值。'}</small></div>
        {visible.length === 0 ? <Empty icon={<Utensils size={20} />} title="这一页还是空白" description="记下第一餐，糯米也会陪你吃一口。" /> : <ul className="record-list">{visible.map(f => <li className="record" key={f.id}><IconTile><Utensils size={15} /></IconTile><span className="record-name"><strong>{f.name}</strong><small>{f.meal} · {time(f.at)} · {f.estimated ? '约 ' : ''}{f.kcal} 千卡{f.estimated ? '（估计）' : ''}</small>{f.nutrition && <small>{nutritionLabel(f.nutrition)}</small>}</span><Controls name={f.name} onEdit={() => begin(f)} onDelete={() => { onDelete(f.id); if (edit === f.id) reset(); }} /></li>)}</ul>}
      </section>
    </div>
  </>;
}
const activityIcons = [Footprints, Zap, Dumbbell, Heart, Bike, Moon];
export function ExercisePage({ exercises, today, onSave, onDelete }: { exercises: Exercise[]; onSave: Mutate<ExerciseInput> } & Common) {
  const [edit, setEdit] = useState<string>();
  const [activity, setActivity] = useState<Activity>('散步');
  const [minutes, setMinutes] = useState('');
  const [error, setError] = useState('');
  const [date, setDate] = useState<string>();
  const rest = activity === '休息日';
  const day = date || today;
  const visible = exercises.filter(r => r.day === day).toReversed();
  function reset() { setEdit(undefined); setActivity('散步'); setMinutes(''); setError(''); }
    function submit(e: FormEvent) {
    e.preventDefault();
    // 在第二个参数 edit 后面加上 day
    const problem = onSave({ activity, minutes: rest ? 0 : Number(minutes) }, edit, day);
    if (problem) return setError(problem);
    // if (!edit) setDate(undefined); 👈 记得把这行注释掉或删掉
    reset();
  }
  return <>
    <Heading label="MOVE AT YOUR PACE" title="运动打卡" subtitle="散步、伸展、认真休息，都可以是照顾自己的方式。" />
    <div className="content-grid">
      <section className="card panel"><SectionTitle title={edit ? '修改记录' : '今天怎么动？'} detail="找一个适合你今天节奏的选项。"><IconTile tone="green"><Footprints size={20} /></IconTile></SectionTitle>
        <form className="form" onSubmit={submit}>
          <fieldset className="field-wrap"><legend>运动类型</legend><div className="activity-grid">{activities.map((a, i) => { const Icon = activityIcons[i]; return <button id={i === 0 ? 'activity-first' : undefined} type="button" key={a} aria-pressed={a === activity} onClick={() => { setActivity(a); setError(''); }}><Icon size={16} />{a}</button>; })}</div></fieldset>
          {rest ? <p className="soft-note">休息日无需填时长，也可以获得今天的活动经验。</p> : <label className="field">运动时长（分钟）<input type="number" inputMode="numeric" min={1} max={1440} step={1} required value={minutes} placeholder="例如：20" onChange={e => setMinutes(e.target.value)} /></label>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-actions"><button className="primary" type="submit"><Plus size={17} />{edit ? '保存修改' : rest ? '记录休息日' : '完成打卡'}</button>{edit && <button type="button" className="secondary" onClick={reset}>取消修改</button>}</div>
        </form>
      </section>
      <section className="card panel"><SectionTitle title={day === today ? '今日活动' : '活动记录'} detail={`${visible.length} 条 · ${visible.reduce((s, r) => s + r.minutes, 0)} 分钟`} />
        <DayFilter days={exercises.map(r => r.day)} today={today} day={day} onDay={setDate} />
        {visible.length === 0 ? <Empty icon={<Footprints size={20} />} title="今天的故事还没写下" description="记一次运动，或告诉糯米今天是休息日。" /> : <ul className="record-list">{visible.map(r => { const Icon = activityIcons[activities.indexOf(r.activity)]; return <li className="record" key={r.id}><IconTile tone={r.activity === '休息日' ? 'lilac' : 'green'}><Icon size={15} /></IconTile><span className="record-name"><strong>{r.activity}</strong><small>{time(r.at)}{r.minutes ? ` · ${r.minutes} 分钟` : ''}</small></span><Controls name={r.activity} onEdit={() => { setEdit(r.id); setActivity(r.activity); setMinutes(r.minutes ? String(r.minutes) : ''); setError(''); document.getElementById('activity-first')?.focus(); }} onDelete={() => { onDelete(r.id); if (edit === r.id) reset(); }} /></li>; })}</ul>}
      </section>
    </div>
  </>;
}
