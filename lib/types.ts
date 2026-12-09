export type WeightRecord = { date: string; weight: number };
export type UserProfile = { 
  height: number; 
  targetWeight?: number;
  weights: WeightRecord[]; 
};

export const meals = ['早餐', '午餐', '晚餐', '加餐'] as const;
export type Meal = typeof meals[number]; // 👈 补全了 Meal

export const activities = ['散步', '跑步', '力量训练', '瑜伽', '骑行', '休息日'] as const;
export type Activity = string; // 👈 放宽了 Activity

export type Outfit = 'none' | 'bow' | 'lilac' | 'glasses' | 'headband' | 'crown' | 'magic' | 'scarf' | 'helmet' | 'wings';
export type Reward = 'care' | 'food' | 'exercise' | 'rest';
export type Motion = 'idle' | 'pet' | 'eat' | 'jump' | 'sleep' | 'celebrate' | 'dance' | 'spin' | 'tickle' | 'wave' | 'roll';
export type Nutrition = { protein?: number; carbs?: number; fat?: number };

export type FoodInput = { name: string; meal: Meal; kcal: number; weight?: string; nutrition?: Nutrition; estimated?: boolean };
export type Food = FoodInput & { id: string; day: string; at: number };

export type ExerciseInput = { 
  activity: string;
  equipment?: string;
  minutes: number;
  weight?: number;
  sets?: number;
  reps?: number;
  distance?: number;
  kcal?: number;
};
export type Exercise = ExerciseInput & { id: string; day: string; at: number };
export type Award = { kind: Reward; day: string; at: number };

export type FamilyMember = { id: string; name: string; outfit: Outfit; xp: number; type?: import('./pets').PetType; };

export type Save = { 
  version: 1;
  pet?: {type: import('./pets').PetType; name: string};
  foods: Food[]; 
  exercises: Exercise[]; 
  awards: Award[]; 
  outfit: Outfit; 
  sleeping: boolean;
  members?: FamilyMember[]; 
  userProfile?: UserProfile;
};

export const rewards = { care: 5, food: 15, exercise: 20, rest: 10 } satisfies Record<Reward, number>;
export const rewardLabels = { care: '陪糯米玩', food: '记录一餐', exercise: '完成运动', rest: '记下休息日' } satisfies Record<Reward, string>;

export const outfits = [
  { id: 'none', label: '奶油糯米', level: 1, description: '软乎乎的原始装扮' },
  { id: 'bow', label: '草莓领结', level: 2, description: '给糯米戴上一点甜' },
  { id: 'lilac', label: '紫芋糯米', level: 3, description: '换上一身淡紫绒毛' },
  { id: 'glasses', label: '学霸眼镜', level: 5, description: '努力学习健身知识的糯米' },
  { id: 'headband', label: '运动发带', level: 8, description: '准备去举铁的硬核兔兔！' },
  { id: 'scarf', label: '活力红围巾', level: 10, description: '冬天也要暖暖地运动！' },
  { id: 'crown', label: '黄金皇冠', level: 12, description: '属于自律者的至高荣耀' },
  { id: 'helmet', label: '宇航员头盔', level: 15, description: '探索宇宙的健身精神' },
  { id: 'magic', label: '魔法披风', level: 20, description: '坚持打卡的你，就是糯米心中的超级英雄！' },
  { id: 'wings', label: '天使翅膀', level: 25, description: '羽化登仙，极度自律的象征！' },
] as const;

// 👈 补全了海报需要的函数
export function getOutfitLabel(id: string) {
  return outfits.find(o => o.id === id)?.label || id;
}