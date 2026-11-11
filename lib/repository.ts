import {fresh, restore} from './domain';
import type {Save} from './types';

export const saveKey='fitmate.save.v1';
const invalidMessage='检测到部分本地数据损坏，已尽量恢复可用记录。';
const unavailableMessage='浏览器暂时无法写入本地存储，本次记录可能在刷新后丢失。';
type Snapshot={save:Save;notice:string};
const initial:Snapshot={save:fresh(),notice:''};
let snapshot=initial;
let lastRaw:string|null|undefined;
let volatile=false;
const listeners=new Set<()=>void>();
function update(next:Snapshot){snapshot=next;for(const listener of listeners)listener();}
function refresh(){
  if(volatile)return snapshot;
  try {
    const raw=localStorage.getItem(saveKey);
    if(raw===lastRaw)return snapshot;
    lastRaw=raw;
    if(raw===null){snapshot=initial;return snapshot;}
    try {
      const result=restore(JSON.parse(raw));
      snapshot={save:result.save,notice:result.repaired?invalidMessage:''};
    }catch{snapshot={save:fresh(),notice:invalidMessage};}
  }catch{volatile=true;snapshot={...snapshot,notice:unavailableMessage};}
  return snapshot;
}
export const repository = {
  serverSnapshot:()=>initial,
  read:refresh,
  write(save:Save){
    try {
      const raw=JSON.stringify(save);
      localStorage.setItem(saveKey,raw);
      lastRaw=raw;volatile=false;update({save,notice:''});
    }catch{volatile=true;update({save,notice:unavailableMessage});}
  },
  subscribe(listener:()=>void){
    listeners.add(listener);
    const onStorage=(e:StorageEvent)=>{if(e.key===saveKey||e.key===null)listener();};
    window.addEventListener('storage',onStorage);
    return ()=>{listeners.delete(listener);window.removeEventListener('storage',onStorage);};
  },
};
