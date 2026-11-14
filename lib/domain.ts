import { activities, meals, outfits, rewards, type Award, type Exercise, type ExerciseInput, type Food, type FoodInput, type Nutrition, type Outfit, type Reward, type Save } from './types';

export function fresh(): Save { return { version: 1, foods: [], exercises: [], awards: [], outfit: 'none', sleeping: false }; }

export function dayKey(date = new Date()): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function levelFor(total: number) {
  let level = 1, current = total, max = 40;
  while (current >= max) { current -= max; level++; max += 20; }
  return { level, current, max, total };
}

export const progress = (save: Save) => levelFor(save.awards.reduce((sum, a) => sum + rewards[a.kind], 0));

function slot(kind: Reward) { return kind === 'rest' ? 'exercise' : kind; }

export function hasReward(awards: Award[], kind: Reward, day: string) {
  return awards.some(a => slot(a.kind) === slot(kind) && a.day === day);
}

export function award(save: Save, kind: Reward, day: string, at: number) {
  if (hasReward(save.awards, kind, day)) return { save, gained: 0, leveled: false };
  const next = { ...save, awards: [...save.awards, { kind, day, at }] };
  return { save: next, gained: rewards[kind], leveled: progress(next).level > progress(save).level };
}

export function canWear(save: Save, id: Outfit) {
  const outfit = outfits.find(o => o.id === id);
  return !!outfit && progress(save).level >= outfit.level;
}

const isInt = (n: unknown, min: number, max: number): n is number => typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export function readNutrition(raw: unknown): Nutrition | undefined {
  if (!obj(raw)) return;
  const result: Nutrition = {};
  for (const key of ['protein', 'carbs', 'fat'] as const) {
    const v = raw[key];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 2000) result[key] = Math.round(v * 10) / 10;
  }
  return Object.keys(result).length ? result : undefined;
}

export function foodError(input: FoodInput) {
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.trim().length > 80) return '请输入 1–80 个字符的食物名称。';
  if (!meals.includes(input.meal)) return '请选择有效的餐次。';
  if (!isInt(input.kcal, 0, 20000)) return '热量应为 0–20,000 之间的整数。';
}

export function exerciseError(input: ExerciseInput) {
  if (input.activity === '休息日' && input.minutes !== 0) return '休息日无需填写时长。';
  if (input.activity !== '休息日' && !input.weight && (!Number.isInteger(input.minutes) || input.minutes < 1 || input.minutes > 1440)) return '运动时长应为 1-1,440 分钟之间的整数。';
}

export type Mutation = { error: string } | { save: Save; gained: number; leveled: boolean };
type Stamp = { id: string; day: string; at: number };

export function putFood(save: Save, input: FoodInput, stamp: Stamp, id?: string): Mutation {
  const error = foodError(input);
  if (error) return { error };
  const prev = id ? save.foods.find(r => r.id === id) : undefined;
  if (id && !prev) return { error: '找不到这条饮食记录，请刷新后再试。' };
  const value: Food = { id: stamp.id, day: stamp.day, at: stamp.at, ...input };
  if (prev) return { save: { ...save, foods: save.foods.map(r => r.id === id ? { ...value, id: prev.id, day: prev.day, at: prev.at } : r) }, gained: 0, leveled: false };
  if (save.foods.some(f => f.day === value.day && f.name === value.name && f.meal === value.meal && f.kcal === value.kcal && Math.abs(value.at - f.at) < 1500)) return { error: '刚刚已保存相同的一餐。' };
  return award({ ...save, foods: [...save.foods, value], sleeping: false }, 'food', stamp.day, stamp.at);
}

export function putExercise(save: Save, input: ExerciseInput, stamp: Stamp, id?: string): Mutation {
  const error = exerciseError(input);
  if (error) return { error };
  const prev = id ? save.exercises.find(r => r.id === id) : undefined;
  if (id && !prev) return { error: '找不到这条活动记录，请刷新后再试。' };
  const rest = input.activity === '休息日', day = prev?.day ?? stamp.day;
  if (rest && save.exercises.some(r => r.day === day && r.activity === '休息日' && r.id !== id)) return { error: '这一天已经记录了休息日。' };
  const value: Exercise = {
    ...stamp,
    activity: input.activity,
    minutes: input.minutes,
    weight: input.weight,
    sets: input.sets,
    reps: input.reps,
    distance: input.distance,
    kcal: input.kcal 
  };
  if (prev) return { save: { ...save, exercises: save.exercises.map(r => r.id === id ? { ...value, id: prev.id, day: prev.day, at: prev.at } : r) }, gained: 0, leveled: false };
  if (save.exercises.some(r => r.day === day && r.activity === value.activity && r.minutes === value.minutes && Math.abs(value.at - r.at) < 1500)) return { error: '刚刚已保存相同的活动。' };
  return award({ ...save, exercises: [...save.exercises, value], sleeping: rest }, rest ? 'rest' : 'exercise', stamp.day, stamp.at);
}

function validDay(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const date = new Date(s + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === s;
}

function validStamp(x: Record<string, unknown>): x is Record<string, unknown> & Stamp {
  return typeof x.id === 'string' && x.id.length > 0 && x.id.length <= 100 && validDay(x.day) && isInt(x.at, 0, 253402300799999);
}

function list<T extends { id: string }>(raw: unknown, parse: (x: unknown) => T | undefined) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>(), result: T[] = [];
  for (const entry of raw) {
    const item = parse(entry);
    if (item && !seen.has(item.id)) { seen.add(item.id); result.push(item); }
  }
  return result;
}

export function restore(raw: unknown): { save: Save; repaired: boolean } {
  if (!obj(raw) || raw.version !== 1) return { save: fresh(), repaired: true };
  const foods = list(raw.foods, x => {
    if (!obj(x) || !validStamp(x)) return;
    const { id, day, at, name, meal, kcal } = x;
    if (typeof name !== 'string' || !name.trim() || name.length > 80 || !meals.includes(meal as Food['meal']) || !isInt(kcal, 0, 20000)) return;
    return { id, day, at, name: name.trim(), meal: meal as Food['meal'], kcal, estimated: x.estimated === true, nutrition: readNutrition(x.nutrition) };
  });
  
  const exercises = list(raw.exercises, x => {
    if (!obj(x) || !validStamp(x)) return;
    const { id, day, at, activity, minutes } = x;
    // 👈 核心修复：加上 as any
    if (!activities.includes(activity as any) || !isInt(minutes, activity === '休息日' ? 0 : 1, activity === '休息日' ? 0 : 1440)) return;
    return { id, day, at, activity: activity as Exercise['activity'], minutes, weight: x.weight as number, sets: x.sets as number, reps: x.reps as number, distance: x.distance as number, kcal: x.kcal as number };
  });

  const awards: Award[] = [];
  const ledger = new Set<string>();
  if (Array.isArray(raw.awards)) for (const a of raw.awards) {
    if (!obj(a) || typeof a.kind !== 'string' || !Object.hasOwn(rewards, a.kind) || !validDay(a.day) || !isInt(a.at, 0, 253402300799999)) continue;
    const kind = a.kind as Reward, key = a.day + slot(kind);
    if (!ledger.has(key)) { ledger.add(key); awards.push({ kind, day: a.day, at: a.at }); }
  }
  const save: Save = { version: 1, foods, exercises, awards, outfit: 'none', sleeping: raw.sleeping === true };
  if (canWear(save, raw.outfit as Outfit)) save.outfit = raw.outfit as Outfit;
  const repaired = save.outfit !== raw.outfit || typeof raw.sleeping !== 'boolean' || foods.length !== (Array.isArray(raw.foods) ? raw.foods.length : -1) || exercises.length !== (Array.isArray(raw.exercises) ? raw.exercises.length : -1) || awards.length !== (Array.isArray(raw.awards) ? raw.awards.length : -1);
  return { save, repaired };
}