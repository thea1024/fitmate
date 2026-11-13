import {readNutrition} from './domain';
import type {Nutrition} from './types';
export const maxPhotoBytes=5*1024*1024;
export const photoTypes=['image/jpeg','image/png','image/webp'] as const;
export type PhotoType=typeof photoTypes[number];
export type Estimate={name:string;kcal:number;nutrition?:Nutrition};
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
  const {name,kcal,nutrition}=value as Record<string,unknown>;
  if(typeof name!=='string'||!name.trim()||name.trim().length>80||typeof kcal!=='number'||!Number.isFinite(kcal)||kcal<0||kcal>20000)return;
  return {name:name.trim(),kcal:Math.round(kcal),nutrition:readNutrition(nutrition)};
}
export function parseVisionText(text: unknown): Estimate[] | undefined {
  if (typeof text !== 'string' || text.length > 12000) return;
  
  try {
    // 提取 JSON 数组
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) return;

    const parsed = JSON.parse(match[0]);
    console.log("🤖 解析后的对象:", parsed);

    if (!Array.isArray(parsed)) return;

    const estimates = parsed
      .map(item => {
        const est = readEstimate(item);
        console.log("🤖 单条校验:", item, "=>", est);
        return est;
      })
      .filter((item): item is Estimate => item !== undefined);

    console.log("🤖 最终有效的数据:", estimates);
    return estimates.length > 0 ? estimates : undefined;

  } catch (e) {
    console.error("解析或校验失败:", e);
    return undefined;
  }
}