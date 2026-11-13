export const meals = ['早餐', '午餐', '晚餐', '加餐'] as const;
export const activities = ['散步', '跑步', '力量训练', '瑜伽', '骑行', '休息日'] as const;
export type Meal = typeof meals[number];
export type Activity = typeof activities[number];
export type Outfit = 'none' | 'bow' | 'lilac';
export type Reward = 'care' | 'food' | 'exercise' | 'rest';
export type Motion = 'idle' | 'pet' | 'eat' | 'jump' | 'sleep' | 'celebrate';
export type Nutrition = { protein?: number; carbs?: number; fat?: number };
export type FoodInput = { name: string; meal: Meal; kcal: number; weight?: string; nutrition?: Nutrition; estimated?: boolean };
export type Food = FoodInput & { id: string; day: string; at: number };
export type ExerciseInput = { activity: Activity; minutes: number };
export type Exercise = ExerciseInput & { id: string; day: string; at: number };
export type Award = { kind: Reward; day: string; at: number };
export type Save = { version: 1; foods: Food[]; exercises: Exercise[]; awards: Award[]; outfit: Outfit; sleeping: boolean };
export const rewards = { care: 5, food: 15, exercise: 20, rest: 10 } satisfies Record<Reward, number>;
export const rewardLabels = { care: '陪糯米玩', food: '记录一餐', exercise: '完成运动', rest: '记下休息日' } satisfies Record<Reward, string>;
export const outfits = [
  { id: 'none', label: '奶油糯米', level: 1, description: '软乎乎的原始装扮' },
  { id: 'bow', label: '草莓领结', level: 2, description: '给糯米戴上一点甜' },
  { id: 'lilac', label: '紫芋糯米', level: 3, description: '换上一身淡紫绒毛' },
] as const;
