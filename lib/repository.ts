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
let scope='personal';
const storageKey=()=>scope==='personal'?saveKey:`fitmate.demo.v1.${scope}`;
const storage=()=>scope==='personal'?localStorage:sessionStorage;
const listeners=new Set<()=>void>();
const writers=new Set<(save:Save,scope:string)=>void>();
function update(next:Snapshot){snapshot=next;for(const listener of listeners)listener();}
function refresh(){
  if(volatile)return snapshot;
  try {
    const raw=storage().getItem(storageKey());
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
  scope:()=>scope,
  cached(next:string){
    try{const raw=(next==='personal'?localStorage:sessionStorage).getItem(next==='personal'?saveKey:`fitmate.demo.v1.${next}`);return raw?restore(JSON.parse(raw)).save:undefined;}catch{return undefined;}
  },
  activate(next:string,save?:Save){
    scope=next;lastRaw=undefined;volatile=false;
    if(save){
      snapshot={save,notice:''};
      try{lastRaw=JSON.stringify(save);storage().setItem(storageKey(),lastRaw);}catch{volatile=true;}
    }else{snapshot=initial;refresh();}
    update(snapshot);
  },
  onWrite(listener:(save:Save,scope:string)=>void){writers.add(listener);return ()=>{writers.delete(listener);};},
  write(save:Save){
    try {
      const raw=JSON.stringify(save);
      storage().setItem(storageKey(),raw);
      lastRaw=raw;volatile=false;update({save,notice:''});
    }catch{volatile=true;update({save,notice:unavailableMessage});}
    for(const listener of writers)listener(save,scope);
  },
  subscribe(listener:()=>void){
    listeners.add(listener);
    const onStorage=(e:StorageEvent)=>{if(e.key===storageKey()||e.key===null)listener();};
    window.addEventListener('storage',onStorage);
    return ()=>{listeners.delete(listener);window.removeEventListener('storage',onStorage);};
  },
};
