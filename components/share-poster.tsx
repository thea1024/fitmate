'use client';
import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Download, Sparkles, X } from 'lucide-react';
import type {Save} from '@/lib/types';
import type {Level} from './home';
import {usePet} from './pet-context';
import {pets} from '@/lib/pets';

export function SharePoster({
  isOpen, onClose, currentWeight, maxWeight, badgeCount, xp, aiQuote
}: {
  isOpen: boolean; onClose: () => void; save: Save; currentWeight?: number; maxWeight?: number; badgeCount: number; xp: Level; aiQuote: string;
}) {
  const pet=usePet();
  const posterRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  if (!isOpen) return null;

  const handleDownload = async () => {
    if (!posterRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(posterRef.current, { scale: 2, useCORS: true, backgroundColor: null });
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `FitMate-战报-${new Date().toLocaleDateString()}.png`;
      link.href = url;
      link.click();
    } catch (err) {
      console.error(err);
      alert('生成海报失败，请重试');
    } finally {
      setDownloading(false);
    }
  };

  const diff = maxWeight && currentWeight ? (maxWeight - currentWeight).toFixed(1) : '0';

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', zIndex: 99999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <button onClick={onClose} style={{ position: 'absolute', top: 20, right: 20, background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}><X size={32} /></button>
      <div ref={posterRef} style={{ width: '340px', backgroundColor: '#fffaf0', borderRadius: '24px', padding: '32px 24px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', position: 'relative', overflow: 'hidden', border: '2px solid #fce7f3' }}>
        <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '150px', height: '150px', borderRadius: '50%', backgroundColor: '#fce7f3', opacity: 0.5 }} />
        <div style={{ position: 'absolute', bottom: '-30px', left: '-30px', width: '100px', height: '100px', borderRadius: '50%', backgroundColor: '#dcfce7', opacity: 0.5 }} />

        <div style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <span style={{ fontSize: '12px', color: '#be185d', fontWeight: 'bold', letterSpacing: '2px' }}>FITMATE DAILY REPORT</span>
          <h1 style={{ fontSize: '28px', color: '#333', margin: '8px 0', fontWeight: '900' }}>我的专属健康战报</h1>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px', position: 'relative', zIndex: 1 }}>
          <div style={{ flex: 1, backgroundColor: '#fff', padding: '16px', borderRadius: '16px', marginRight: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', textAlign: 'center' }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#be185d' }}>{diff} <span style={{ fontSize: '12px' }}>kg</span></div>
            <div style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>累计减重</div>
          </div>
          <div style={{ flex: 1, backgroundColor: '#fff', padding: '16px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', textAlign: 'center' }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#10b981' }}>{badgeCount} <span style={{ fontSize: '12px' }}>枚</span></div>
            <div style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>减重徽章</div>
          </div>
        </div>

        <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', backgroundColor: '#fdf2f8', padding: '12px 16px', borderRadius: '16px', position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: '40px', marginRight: '12px' }}>{pets.find(p=>p.id===pet.type)?.icon}</div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#be185d' }}>{pet.name} Lv.{xp.level}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>正在和你一起变好！</div>
          </div>
          <div style={{ marginLeft: 'auto', backgroundColor: '#be185d', color: '#fff', fontSize: '12px', padding: '4px 12px', borderRadius: '12px' }}>
            {currentWeight ? `${currentWeight} kg` : '未记录'}
          </div>
        </div>

        <div style={{ marginTop: '20px', padding: '16px', backgroundColor: '#fffbeb', borderRadius: '16px', border: '1px dashed #fcd34d', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#d97706', fontSize: '12px', fontWeight: 'bold', marginBottom: '8px' }}>
            <Sparkles size={14} /> 今日鼓励
          </div>
          <div style={{ fontSize: '14px', color: '#4b5563', lineHeight: '1.6' }}>“{aiQuote}”</div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '10px', color: '#aaa', position: 'relative', zIndex: 1 }}>
          记录今天 · 慢慢变好<br/>
          <span style={{ color: '#be185d', fontWeight: 'bold' }}>和你一起，把照顾自己变成可爱的小事</span>
        </div>
      </div>
      <button onClick={handleDownload} disabled={downloading} style={{ marginTop: '24px', backgroundColor: '#be185d', color: '#fff', border: 'none', padding: '12px 32px', borderRadius: '24px', fontSize: '16px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', cursor: downloading ? 'wait' : 'pointer', boxShadow: '0 4px 12px rgba(190, 24, 93, 0.4)' }}>
        {downloading ? '正在生成...' : <><Download size={20} /> 保存到相册</>}
      </button>
    </div>
  );
}
