'use client';
import {useEffect,useRef,useState} from 'react';
import {pets, type PetType} from '@/lib/pets';
import {PetContext,usePet} from './pet-context';
import {PetStage} from './pet-stage';
export function PetPicker({onSave}:{onSave:(type:PetType,name:string)=>void}){
 const current=usePet();
 const dialog=useRef<HTMLDialogElement>(null);
 const [type,setType]=useState(current.type);
 const [name,setName]=useState(current.name);
 const [error,setError]=useState('');
 useEffect(()=>()=>dialog.current?.close(),[]);
 function open(){setType(current.type);setName(current.name);setError('');dialog.current?.showModal();}
 return <><button className="secondary" onClick={open}>更换宠物</button>
 <dialog ref={dialog} className="pet-picker" aria-labelledby="picker-title">
 <h2 id="picker-title">认识你的小伙伴</h2><p>换一个拥抱，成长和记录一直都在。</p>
 <div className="pet-options">{pets.map(p=><button key={p.id} aria-pressed={type===p.id} onClick={()=>{setType(p.id);setName(p.id===current.type?current.name:p.name);setError('');}}><span aria-hidden="true">{p.icon}</span><strong>{p.name}</strong><small>{p.description}</small></button>)}</div>
 <PetContext.Provider value={{type,name}}><div className="picker-preview"><PetStage pose={{motion:'idle',tick:0}} outfit="none" compact bubble={pets.find(p=>p.id===type)!.description}/></div></PetContext.Provider>
 <form onSubmit={e=>{e.preventDefault();const clean=name.trim();if(!clean||Array.from(clean).length>16||/[\u0000-\u001f\u007f]/.test(clean))return setError('请输入 1–16 个字的名字。');onSave(type,clean);dialog.current?.close();}}>
 <label className="field">给伙伴取个名字<input value={name} maxLength={32} onChange={e=>setName(e.target.value)} required/></label>
 {error&&<p role="alert">{error}</p>}
 <div className="form-actions"><button type="button" className="secondary" onClick={()=>dialog.current?.close()}>取消</button><button className="primary">确认更换</button></div>
 </form></dialog></>;
}
