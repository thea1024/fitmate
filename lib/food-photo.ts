import {readNutrition} from './domain';
import type {Nutrition} from './types';
export const maxPhotoBytes=5*1024*1024;
export const photoTypes=['image/jpeg','image/png','image/webp'] as const;
export type PhotoType=typeof photoTypes[number];
export type Estimate={name:string;kcal:number;estimatedWeight?:number;nutrition?:Nutrition};
export const isPhotoType=(type:unknown):type is PhotoType=>photoTypes.includes(type as PhotoType);
export function photoError(type:string,size:number){
  if(!isPhotoType(type))return '请选择 JPG、PNG 或 WebP 图片。';
  if(size<1||size>maxPhotoBytes)return '图片必须大于 0 且不超过 5 MB。';
}
export function matchesImage(bytes:Uint8Array,type:PhotoType){
  const starts=(signature:number[],offset=0)=>signature.every((byte,i)=>bytes[offset+i]===byte);
  if(type==='image/jpeg')return starts([0xff,0xd8,0xff]);
  if(type==='image/png')return starts([137,80,78,71,13,10,26,10]);
  return starts([82,73,70,70])&&starts([87,69,66,80],8);
}
export function readEstimate(value:unknown):Estimate|undefined {
  if(typeof value!=='object'||value===null)return;
  const {name,kcal,estimatedWeight,nutrition}=value as Record<string,unknown>;
  if(typeof name!=='string'||!name.trim()||name.trim().length>80||typeof kcal!=='number'||!Number.isFinite(kcal)||kcal<0||kcal>20000)return;
  return {
    name:name.trim(),
    kcal:Math.round(kcal),
    ...(typeof estimatedWeight === 'number' && Number.isFinite(estimatedWeight) && estimatedWeight > 0
      ? {estimatedWeight:Math.round(estimatedWeight)} : {}),
    nutrition:readNutrition(nutrition),
  };
}
export function parseVisionText(text: unknown): Estimate[] | undefined {
  if (typeof text !== 'string' || text.length > 12000) return;
  try {
    const raw: unknown = JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
    const estimates = (Array.isArray(raw) ? raw : [raw])
      .map(readEstimate)
      .filter((item): item is Estimate => item !== undefined);
    return estimates.length ? estimates : undefined;
  } catch {
    return undefined;
  }
}
