'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {repository} from '@/lib/repository';
import type {CompanionState,DemoId,Invite,Sharing,CompanionMe} from '@/lib/companions';
import type {Save} from '@/lib/types';
import {restore} from '@/lib/domain';

type Session={token:string;id:DemoId;revision:number;pending?:Save;flight?:Promise<void>;failure?:string};
type Context={
  enabled:boolean;loading:boolean;state?:CompanionState;error:string;syncing:boolean;
  select:(id:DemoId|'personal')=>Promise<void>;refresh:()=>Promise<void>;retry:()=>Promise<void>;
  invite:(sharing:Sharing)=>Promise<Invite>;join:(code:string,sharing:Sharing)=>Promise<void>;
  sharing:(sharing:Sharing)=>Promise<void>;remove:(id:DemoId)=>Promise<void>;cheer:(id:DemoId)=>Promise<void>;
  revoke:()=>Promise<void>;
};
const CompanionContext=createContext<Context|undefined>(undefined);
const sessionKey='fitmate.demo.session.v1';
const pendingKey=(id:DemoId)=>`fitmate.demo.pending.v1.${id}`;
function remember(current:Session,save?:Save){
  try{if(save)sessionStorage.setItem(pendingKey(current.id),JSON.stringify({save,revision:current.revision}));
    else sessionStorage.removeItem(pendingKey(current.id));}catch{}
}
async function request<T>(token?:string,input?:Record<string,unknown>):Promise<T>{
  const response=await fetch('/api/companions',{method:input?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(12_000),
    headers:{...(input?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},
    ...(input?{body:JSON.stringify(input)}:{})});
  const value=await response.json();
  if(!response.ok)throw new Error(value.error||'连接失败，请重试。');
  return value;
}
const message=(error:unknown)=>error instanceof Error?error.message:'连接失败，请重试。';

export function CompanionProvider({children}:{children:ReactNode}){
  const [enabled,setEnabled]=useState(false);
  const [loading,setLoading]=useState(true);
  const [state,setState]=useState<CompanionState>();
  const [error,setError]=useState('');
  const [syncing,setSyncing]=useState(false);
  const session=useRef<Session|undefined>(undefined);
  const alive=useRef(true);
  const stateVersion=useRef(0);

  const flush=useCallback(async(current:Session)=>{
    if(current.flight)return current.flight;
    current.flight=(async()=>{
      if(alive.current)setSyncing(true);
      try{
        while(current.pending){
          const save=current.pending;current.pending=undefined;
          try{
            const value=await request<{me:CompanionMe}>(current.token,{action:'save',save,revision:current.revision});
            current.revision=value.me.revision;current.failure=undefined;remember(current,current.pending);
            if(alive.current&&session.current===current){setState(prev=>prev?{...prev,me:value.me}:prev);setError('');}
          }catch(caught){current.pending??=save;remember(current,current.pending);current.failure=message(caught);throw caught;}
        }
      }finally{current.flight=undefined;if(alive.current)setSyncing(false);}
    })();
    return current.flight;
  },[]);

  const refresh=useCallback(async()=>{
    const current=session.current;if(!current)return;
    const version=stateVersion.current;
    try{
      const next=await request<CompanionState>(current.token);
      if(!alive.current||session.current!==current||version!==stateVersion.current)return;
      // A read must not overwrite edits that are queued or in flight.
      if(!current.pending&&!current.flight&&next.me.revision>current.revision){
        current.revision=next.me.revision;
        repository.activate(current.id,{...next.me.save,userProfile:repository.read().save.userProfile});
      }
      setState(next);
      if(!current.failure)setError('');
    }catch(caught){
      if(alive.current&&session.current===current){
        setError(message(caught));
        // Do not keep showing cached private records if permission cannot be checked.
        setState(prev=>prev?{...prev,friends:[]}:prev);
      }
    }
  },[]);

  useEffect(()=>{
    alive.current=true;
    let cancelled=false;
    void (async()=>{
      try{
        const status=await fetch('/api/companions?status=1',{cache:'no-store'}).then(r=>r.json());
        if(cancelled)return;setEnabled(status.enabled===true);
        if(!status.enabled)return;
        let token:string|undefined;
        try{token=sessionStorage.getItem(sessionKey)||undefined;}catch{}
        if(token){
          try{
            const next=await request<CompanionState>(token);
            if(cancelled)return;
            const current:Session={token,id:next.me.id,revision:next.me.revision};
            let pending:{save:Save;revision:number}|undefined;
            try{const raw=sessionStorage.getItem(pendingKey(next.me.id));if(raw){const value=JSON.parse(raw);if(Number.isSafeInteger(value.revision))pending={save:restore(value.save).save,revision:value.revision};}}catch{}
            session.current=current;
            if(pending){current.pending=pending.save;current.revision=pending.revision;}
            repository.activate(next.me.id,pending?.save??{...next.me.save,userProfile:repository.cached(next.me.id)?.userProfile});setState(next);
            if(pending)void flush(current).catch(caught=>{if(alive.current)setError(message(caught));});
          }catch{try{sessionStorage.removeItem(sessionKey);}catch{}}
        }
      }catch{if(!cancelled)setError('暂时无法连接好友小屋，个人记录仍可使用。');}
      finally{if(!cancelled)setLoading(false);}
    })();
    const off=repository.onWrite((save,scope)=>{
      const current=session.current;
      if(!current||scope!==current.id)return;
      current.pending=save;remember(current,save);
      void flush(current).catch(caught=>{if(alive.current)setError(message(caught));});
    });
    return ()=>{cancelled=true;alive.current=false;off();};
  },[flush]);

  useEffect(()=>{
    const update=()=>{if(!document.hidden)void refresh();};
    const timer=setInterval(update,5000);
    window.addEventListener('focus',update);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',update);};
  },[refresh]);

  async function select(id:DemoId|'personal'){
    stateVersion.current++;
    setLoading(true);setError('');
    try{
      if(session.current?.pending||session.current?.flight)await flush(session.current);
      if(id==='personal'){
        session.current=undefined;
        try{sessionStorage.removeItem(sessionKey);}catch{}
        repository.activate('personal');setState(undefined);return;
      }
      const next=await request<CompanionState&{token:string}>(undefined,{action:'login',userId:id});
      session.current={token:next.token,id,revision:next.me.revision};
      try{sessionStorage.setItem(sessionKey,next.token);}catch{}
      repository.activate(id,{...next.me.save,userProfile:repository.cached(id)?.userProfile});setState(next);
    }catch(caught){setError(message(caught));throw caught;}
    finally{setLoading(false);}
  }
  async function perform(input:Record<string,unknown>){
    stateVersion.current++;
    const current=session.current;if(!current)throw new Error('请先选择演示用户。');
    if(current.pending||current.flight)await flush(current);
    const next=await request<CompanionState&{invite?:Invite}>(current.token,input);
    if(session.current===current){setState(next);setError('');}
    return next;
  }
  const value:Context={enabled,loading,state,error,syncing,select,refresh,
    retry:async()=>{if(session.current?.pending)await flush(session.current);await refresh();},
    invite:async(sharing)=>{const result=await perform({action:'invite',sharing});if(!result.invite)throw new Error('邀请码生成失败。');return result.invite;},
    join:async(code,sharing)=>{await perform({action:'join',code,sharing});},
    sharing:async(sharing)=>{await perform({action:'sharing',sharing});},
    remove:async(friendId)=>{await perform({action:'remove',friendId});},
    cheer:async(friendId)=>{await perform({action:'cheer',friendId});},
    revoke:async()=>{await perform({action:'revoke'});},
  };
  return <CompanionContext.Provider value={value}>{children}</CompanionContext.Provider>;
}
export function useCompanions(){const value=useContext(CompanionContext);if(!value)throw new Error('CompanionProvider is missing');return value;}
