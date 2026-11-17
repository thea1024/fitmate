'use client';
import {useState} from 'react';
import {Users, Copy, CheckCircle2, UserPlus, Link2} from 'lucide-react';
import {IconTile, SectionTitle} from './ui';
import {outfits, type Save} from '@/lib/types';
import {restore} from '@/lib/domain';

export type FamilyInvite = Pick<Save,'foods' | 'exercises' | 'outfit'> & {name:string;xp:number};

function readInvite(code: string): FamilyInvite | undefined {
  try {
    const value = JSON.parse(decodeURIComponent(atob(code.trim())));
    if (!value || typeof value.name !== 'string' || !value.name.trim() ||
      !Array.isArray(value.foods) || !Array.isArray(value.exercises) ||
      !Number.isSafeInteger(value.xp) || value.xp < 0 || !outfits.some(item => item.id === value.outfit)) return;
    const {save} = restore({version:1,foods:value.foods,exercises:value.exercises,awards:[],sleeping:false,outfit:'none'});
    return {name:value.name.trim(),outfit:value.outfit,xp:value.xp,foods:save.foods,exercises:save.exercises};
  } catch {
    return undefined;
  }
}

export function FamilyShare({save,onMerge}:{save:Save;onMerge:(friend:FamilyInvite)=>void}) {
  const [myCode,setMyCode] = useState('');
  const [friendCode,setFriendCode] = useState('');
  const [copied,setCopied] = useState(false);
  const [notice,setNotice] = useState<{message:string;error?:boolean}>();

  function generateCode() {
    const invite: FamilyInvite = {
      name:'糯米的主人',
      outfit:save.outfit,
      foods:save.foods,
      exercises:save.exercises,
      xp:save.awards.length,
    };
    setMyCode(btoa(encodeURIComponent(JSON.stringify(invite))));
    setCopied(false);
    setNotice(undefined);
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(myCode);
      setCopied(true);
      setNotice({message:'邀请码已复制。'});
    } catch {
      setNotice({message:'无法访问剪贴板，请手动复制邀请码。',error:true});
    }
  }

  function handleImport() {
    const friend = readInvite(friendCode);
    if (!friend) {
      setNotice({message:'邀请码无效，请检查是否完整复制。',error:true});
      return;
    }
    onMerge(friend);
    setFriendCode('');
    setNotice({message:`${friend.name}已加入小家。`});
  }

  return (
    <section className="card panel journal-panel family-card">
      <SectionTitle title="共享小家" detail="交换邀请码，与朋友共享饮食和运动记录。">
        <IconTile tone="pink"><Users size={19}/></IconTile>
      </SectionTitle>
      <div className="family-members" aria-label="小家成员">
        <span className="count-pill">你 · 房主</span>
        {save.members?.map(member => <span key={member.id} className="count-pill">{member.name}</span>)}
      </div>
      <div className="family-options">
        <div className="family-option">
          <h3>邀请朋友</h3>
          {myCode ? <input readOnly aria-label="我的邀请码" value={myCode} onFocus={event => event.target.select()}/>
            : <p className="field-hint">邀请码包含你的饮食和运动记录。</p>}
          {myCode
            ? <button type="button" className="secondary" onClick={copyCode}>{copied ? <CheckCircle2 size={14}/> : <Copy size={14}/>} {copied ? '已复制' : '复制邀请码'}</button>
            : <button type="button" className="secondary" onClick={generateCode}><Link2 size={14}/> 生成邀请码</button>}
        </div>
        <form className="family-option" onSubmit={event => {event.preventDefault();handleImport();}}>
          <h3>加入朋友的小家</h3>
          <input type="text" aria-label="朋友的邀请码" placeholder="粘贴朋友的邀请码" value={friendCode}
            onChange={event => {setFriendCode(event.target.value);setNotice(undefined);}}/>
          <button type="submit" className="secondary" disabled={!friendCode.trim()}><UserPlus size={14}/> 加入共享</button>
        </form>
      </div>
      {notice && <p className={notice.error ? 'error' : 'field-hint'} role={notice.error ? 'alert' : 'status'}>{notice.message}</p>}
    </section>
  );
}
