export type ExerciseCategory = '全部' | '胸' | '背' | '肩' | '手臂' | '腿' | '臀' | '核心' | '有氧';
export type ExerciseItem = {
  id: string;
  name: string;
  category: ExerciseCategory;
  type: 'strength' | 'cardio';
};

export const gymExercises: ExerciseItem[] = [
  // 胸部
  { id: 'chest_1', name: '杠铃卧推', category: '胸', type: 'strength' },
  { id: 'chest_2', name: '哑铃飞鸟', category: '胸', type: 'strength' },
  { id: 'chest_3', name: '上斜哑铃推举', category: '胸', type: 'strength' },
  { id: 'chest_4', name: '双杠臂屈伸', category: '胸', type: 'strength' },
  { id: 'chest_5', name: '蝴蝶机夹胸', category: '胸', type: 'strength' },
  { id: 'chest_6', name: '坐姿推胸机', category: '胸', type: 'strength' },
  { id: 'chest_7', name: '绳索夹胸', category: '胸', type: 'strength' },
  // 背部
  { id: 'back_1', name: '引体向上', category: '背', type: 'strength' },
  { id: 'back_2', name: '高位下拉', category: '背', type: 'strength' },
  { id: 'back_3', name: '坐姿划船', category: '背', type: 'strength' },
  { id: 'back_4', name: '杠铃硬拉', category: '背', type: 'strength' },
  { id: 'back_5', name: '哑铃单臂划船', category: '背', type: 'strength' },
  // 肩部 👈 新增
  { id: 'shoulder_1', name: '哑铃推举', category: '肩', type: 'strength' },
  { id: 'shoulder_2', name: '哑铃侧平举', category: '肩', type: 'strength' },
  { id: 'shoulder_3', name: '哑铃前平举', category: '肩', type: 'strength' },
  { id: 'shoulder_4', name: '反向飞鸟', category: '肩', type: 'strength' },
  { id: 'shoulder_5', name: '面拉 (Face Pull)', category: '肩', type: 'strength' },
  { id: 'shoulder_6', name: '阿诺德推举', category: '肩', type: 'strength' },
  { id: 'shoulder_7', name: '坐姿肩推机', category: '肩', type: 'strength' },
  // 手臂 👈 新增
  { id: 'arm_1', name: '杠铃弯举', category: '手臂', type: 'strength' },
  { id: 'arm_2', name: '哑铃锤式弯举', category: '手臂', type: 'strength' },
  { id: 'arm_3', name: '绳索下压', category: '手臂', type: 'strength' },
  { id: 'arm_4', name: '仰卧臂屈伸', category: '手臂', type: 'strength' },
  { id: 'arm_5', name: '窄距卧推', category: '手臂', type: 'strength' },
  // 腿部
  { id: 'leg_1', name: '杠铃深蹲', category: '腿', type: 'strength' },
  { id: 'leg_2', name: '倒蹬机', category: '腿', type: 'strength' },
  { id: 'leg_3', name: '哑铃弓步蹲', category: '腿', type: 'strength' },
  { id: 'leg_4', name: '腿弯举', category: '腿', type: 'strength' },
  { id: 'leg_5', name: '站姿提踵', category: '腿', type: 'strength' },
  { id: 'leg_6', name: '坐姿腿屈伸', category: '腿', type: 'strength' },
  { id: 'leg_7', name: '史密斯深蹲', category: '腿', type: 'strength' },
  // 臀部
  { id: 'glute_1', name: '杠铃臀推', category: '臀', type: 'strength' },
  { id: 'glute_2', name: '臀桥', category: '臀', type: 'strength' },
  { id: 'glute_3', name: '罗马尼亚硬拉', category: '臀', type: 'strength' },
  { id: 'glute_4', name: '坐姿髋外展', category: '臀', type: 'strength' },
  { id: 'glute_5', name: '绳索后踢腿', category: '臀', type: 'strength' },
  { id: 'glute_6', name: '保加利亚单腿蹲', category: '臀', type: 'strength' },
  // 核心
  { id: 'core_1', name: '卷腹', category: '核心', type: 'strength' },
  { id: 'core_2', name: '平板支撑', category: '核心', type: 'strength' },
  { id: 'core_3', name: '俄罗斯转体', category: '核心', type: 'strength' },
  { id: 'core_4', name: '悬垂举腿', category: '核心', type: 'strength' },
  { id: 'core_5', name: '健腹轮', category: '核心', type: 'strength' },
  // 有氧
  { id: 'cardio_1', name: '跑步机', category: '有氧', type: 'cardio' },
  { id: 'cardio_2', name: '椭圆机', category: '有氧', type: 'cardio' },
  { id: 'cardio_3', name: '动感单车', category: '有氧', type: 'cardio' },
  { id: 'cardio_4', name: '爬楼机', category: '有氧', type: 'cardio' },
  { id: 'cardio_5', name: '划船机', category: '有氧', type: 'cardio' },
  { id: 'cardio_6', name: '跳绳', category: '有氧', type: 'cardio' },
  { id: 'cardio_7', name: '户外跑步', category: '有氧', type: 'cardio' },
  { id: 'cardio_8', name: '户外骑行', category: '有氧', type: 'cardio' },
  { id: 'cardio_9', name: '游泳', category: '有氧', type: 'cardio' },
  { id: 'cardio_10', name: '快走', category: '有氧', type: 'cardio' },
];
export type EquipmentMatch = {name:string; exerciseIds:string[]};

export function readEquipmentMatch(value: unknown): EquipmentMatch | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const {name, exerciseIds} = value as Record<string, unknown>;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) return;
  const ids = Array.isArray(exerciseIds)
    ? [...new Set(exerciseIds.filter((id): id is string => typeof id === 'string' && gymExercises.some(item => item.id === id)))].slice(0,5)
    : [];
  return {name:name.trim(),exerciseIds:ids};
}
