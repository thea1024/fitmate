export const pets = [
  {id:'bunny',name:'糯米兔',icon:'🐰',fur:'#fff1dc',description:'软乎乎的老朋友'},
  {id:'pig',name:'蜜桃猪',icon:'🐷',fur:'#f6c7bd',description:'把日子过得甜一点'},
  {id:'sheep',name:'棉花羊',icon:'🐑',fur:'#e9d3b6',description:'一团温暖的棉花糖'},
  {id:'tiger',name:'布丁虎',icon:'🐯',fur:'#edba7b',description:'小小勇气，大大拥抱'},
] as const;
export type PetType=typeof pets[number]['id'];
export const isPetType=(value:unknown):value is PetType=>pets.some(p=>p.id===value);
export function petProfile(value:unknown):{type:PetType;name:string}{
  const raw=typeof value==='object'&&value!==null?value as Record<string,unknown>:{};
  const type=isPetType(raw.type)?raw.type:'bunny';
  const name=typeof raw.name==='string'?raw.name.trim():'';
  return {type,name:name&&Array.from(name).length<=16&&!/[\u0000-\u001f\u007f]/.test(name)?name:pets.find(p=>p.id===type)!.name};
}
