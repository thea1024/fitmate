'use client';
import {useState} from 'react';
import {MessageCircle, X, Send, LoaderCircle, MapPin, Utensils} from 'lucide-react';
import {locationErrorMessage} from '@/lib/location';
import {usePet} from './pet-context';

type ChatContext = { foodText: string; moveText: string; kcalIn: number; kcalOut: number };
type Message = { role: 'assistant' | 'user'; content: string };
type ApproximateLocation = { latitude: number; longitude: number };
type LocationState =
  | { kind: 'idle' | 'pending' }
  | { kind: 'ready'; location: ApproximateLocation }
  | { kind: 'failed'; error: string };

const takeawayRequest = '请给我几个适合做日常午餐或晚餐的外卖搜索词。';
const genericTakeaway = '可以在外卖平台搜这三类：\n1. 鸡肉或豆腐杂粮碗，加一份蔬菜。\n2. 番茄鸡蛋面或米线，按口味加青菜。\n3. 蒸鱼或豆腐套餐，搭配米饭和时蔬。';

export function ChatBox({context}: {context: ChatContext}) {
  const pet = usePet();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [requestError, setRequestError] = useState('');
  const [position, setPosition] = useState<LocationState>({kind:'idle'});

  async function sendMessage(text: string, location?: ApproximateLocation) {
    const message = text.trim();
    if (!message || busy) return;
    setInput('');
    setRequestError('');
    setMessages(prev => [...prev, {role:'user',content:message}]);
    setBusy(true);
    try {
      const response = await fetch('/api/chat', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({message,context,history:messages,location}),
      });
      const data = await response.json();
      if (!response.ok || typeof data.reply !== 'string') {
        setRequestError(typeof data.error === 'string' ? data.error : 'AI 暂时无法回复，请稍后再试。');
      } else {
        setMessages(prev => [...prev, {role:'assistant',content:data.reply}]);
      }
    } catch {
      setRequestError('聊天请求未能连接 FitMate，请检查本地服务。');
    } finally {
      setBusy(false);
    }
  }

  function locate() {
    if (position.kind === 'pending') return;
    if (!window.isSecureContext) {
      setPosition({kind:'failed',error:'当前地址不支持定位。请用本机 127.0.0.1 / localhost 或 HTTPS 打开 FitMate。'});
      return;
    }
    if (!navigator.geolocation) {
      setPosition({kind:'failed',error:'当前浏览器没有提供定位功能。你可以在普通浏览器重试，或手动输入地区。'});
      return;
    }
    setPosition({kind:'pending'});
    try {
      navigator.geolocation.getCurrentPosition(({coords}) => {
        setPosition({kind:'ready',location:{
          latitude:Number(coords.latitude.toFixed(2)),
          longitude:Number(coords.longitude.toFixed(2)),
        }});
      }, error => setPosition({kind:'failed',error:locationErrorMessage(error.code)}), {
        timeout:12_000,
        maximumAge:300_000,
        enableHighAccuracy:false,
      });
    } catch {
      setPosition({kind:'failed',error:locationErrorMessage(1)});
    }
  }

  return <>
    <button type="button" className="chat-toggle" aria-label={open ? '关闭宠物聊天' : '打开宠物聊天'}
      aria-expanded={open} aria-controls="pet-chat" onClick={() => setOpen(!open)}>
      {open ? <X size={24}/> : <MessageCircle size={24}/>}
    </button>
    {open && <section id="pet-chat" className="chat-panel" aria-label="宠物聊天">
      <header>{pet.name}的聊天</header>
      <div className="chat-tools">
        <div className="chat-actions">
          <button type="button" className="secondary" onClick={locate} disabled={position.kind === 'pending'}>
            {position.kind === 'pending' ? <LoaderCircle size={15} className="spin"/> : <MapPin size={15}/>}
            {position.kind === 'pending' ? '正在定位' : '获取定位'}
          </button>
          <button type="button" className="secondary" disabled={busy} onClick={() => {
            setRequestError('');
            setMessages(prev => [...prev, {role:'assistant',content:genericTakeaway}]);
          }}><Utensils size={15}/> 通用外卖建议</button>
        </div>
        {position.kind === 'idle' && <p className="field-hint">可在聊天里输入城市和区名。外卖建议提供品类搜索词。</p>}
        {position.kind === 'failed' && <p role="status" className="field-hint">{position.error}</p>}
        {position.kind === 'ready' && <>
          <p role="status" className="field-hint">已取得大致位置。点击下方按钮后，约 1 公里粒度的位置会发给已配置的 AI 服务。</p>
          <button type="button" className="secondary" disabled={busy}
            onClick={() => sendMessage(takeawayRequest, position.location)}>用大致位置推荐</button>
        </>}
      </div>
      <div className="chat-messages" role="log">
        <p className="chat-message assistant">你好呀，我是{pet.name}。今天想聊聊饮食还是运动？</p>
        {messages.map((message, index) => <p key={index} className={`chat-message ${message.role}`}>{message.content}</p>)}
        {busy && <p role="status" className="field-hint">正在回复…</p>}
        {requestError && <p role="alert" className="error">{requestError}</p>}
      </div>
      <form className="chat-form" onSubmit={event => {event.preventDefault(); void sendMessage(input);}}>
        <input value={input} onChange={event => setInput(event.target.value)} maxLength={2000}
          aria-label="聊天消息" placeholder="想聊什么？"/>
        <button type="submit" className="primary" aria-label="发送消息" disabled={busy || !input.trim()}><Send size={17}/></button>
      </form>
    </section>}
  </>;
}
