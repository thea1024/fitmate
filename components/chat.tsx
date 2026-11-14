'use client';
import { useState } from 'react';
import { MessageCircle, X, Send, LoaderCircle, MapPin, Utensils } from 'lucide-react';

export function ChatBox({ context }: { context: any }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<{role:string, content:string}[]>([
    { role: 'assistant', content: '你好呀！我是糯米。今天吃喝练得怎么样？需要我给你点建议吗？\n\n（点下方按钮，我可以帮你定位并推荐减脂外卖哦~）' }
  ]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || busy) return;
    const userMsg = text;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setBusy(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, context, history: messages })
      });
      const data = await res.json();
      if (data.reply) {
        setMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: '哎呀，我脑子卡壳了。' }]);
      }
    } catch {
       setMessages(prev => [...prev, { role: 'assistant', content: '网络连接断开啦。' }]);
    } finally {
      setBusy(false);
    }
  };

  // 👇 核心逻辑：获取定位并发送纯净的推荐请求
  const handleLocationRecommend = () => {
    if (!navigator.geolocation) {
      alert('您的浏览器不支持定位功能');
      return;
    }
    
    setMessages(prev => [...prev, { role: 'user', content: '正在获取您的定位...' }]);
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // 拿到经纬度，发给 AI
        const { latitude, longitude } = position.coords;
        sendMessage(`我的位置在纬度 ${latitude.toFixed(4)}，经度 ${longitude.toFixed(4)} 附近。请结合我的健康数据，帮我推荐几个适合减脂的外卖，并告诉我点外卖的注意事项。`);
      },
      (error) => {
        // 如果用户拒绝授权，就退化为不包含具体位置的推荐
        sendMessage('我拒绝提供位置，请帮我推荐几个适合减脂的外卖，并告诉我点外卖的注意事项。');
      },
      { timeout: 10000 }
    );
  };

  return (
    <>
      {/* 悬浮按钮 */}
      <button 
        onClick={() => setOpen(!open)}
        style={{ position: 'fixed', bottom: '80px', right: '20px', width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#be185d', color: '#fff', border: 'none', cursor: 'pointer', boxShadow: '0 4px 12px rgba(190, 24, 93, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999 }}
      >
        {open ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      {/* 聊天面板 */}
      {open && (
        <div style={{ position: 'fixed', bottom: '150px', right: '20px', width: '360px', height: '500px', backgroundColor: '#fff', borderRadius: '16px', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', display: 'flex', flexDirection: 'column', zIndex: 999, overflow: 'hidden', border: '1px solid #eee' }}>
          <div style={{ padding: '12px 16px', backgroundColor: '#fdf2f8', borderBottom: '1px solid #fce7f3', fontWeight: 'bold', color: '#be185d' }}>
            🐰 糯米教练
          </div>

          {/* 快捷功能栏 */}
          <div style={{ padding: '8px', borderBottom: '1px solid #eee', display: 'flex', gap: '8px', overflowX: 'auto', backgroundColor: '#fff' }}>
            <button 
              onClick={() => sendMessage('请根据我今天的数据，给我生成一份简短的健康总结报告！')}
              style={{ whiteSpace: 'nowrap', fontSize: '12px', padding: '6px 12px', borderRadius: '12px', border: '1px solid #fce7f3', backgroundColor: '#fdf2f8', color: '#be185d', cursor: 'pointer' }}
            >
              📝 今日总结
            </button>
            <button 
              onClick={handleLocationRecommend}
              style={{ whiteSpace: 'nowrap', fontSize: '12px', padding: '6px 12px', borderRadius: '12px', border: '1px solid #e0f2fe', backgroundColor: '#f0f9ff', color: '#0284c7', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <MapPin size={12} /> 附近减脂外卖
            </button>
          </div>
          
          <div style={{ flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                <div style={{ padding: '10px 14px', borderRadius: '12px', fontSize: '14px', lineHeight: '1.6', backgroundColor: m.role === 'user' ? '#be185d' : '#f3f4f6', color: m.role === 'user' ? '#fff' : '#333', borderBottomRightRadius: m.role === 'user' ? '4px' : '12px', borderBottomLeftRadius: m.role === 'assistant' ? '4px' : '12px', whiteSpace: 'pre-wrap' }}>
                  {m.content}
                </div>
              </div>
            ))}
            {busy && <div style={{ fontSize: '12px', color: '#888' }}>糯米正在思考...</div>}
          </div>

          <div style={{ padding: '12px', borderTop: '1px solid #eee', display: 'flex', gap: '8px' }}>
            <input 
              value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
              placeholder="想吃点啥？问问糯米..." 
              style={{ flex: 1, padding: '10px 14px', borderRadius: '20px', border: '1px solid #ddd', outline: 'none', fontSize: '14px' }}
            />
            <button onClick={() => sendMessage(input)} disabled={busy} style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#be185d', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Send size={18} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}