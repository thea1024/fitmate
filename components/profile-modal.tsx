// @ts-nocheck
'use client';
import { useState } from 'react';
import { Activity, Scale, X, Calendar, History, Trash2 } from 'lucide-react'; 
import { repository } from '@/lib/repository';
import { award } from '@/lib/domain';
import type { Save, UserProfile } from '@/lib/types';

export function ProfileModal({ save, isOpen, onClose, onSelectDate, currentViewDate }: { save: Save, isOpen: boolean, onClose: () => void, onSelectDate: (date: string) => void, currentViewDate: string }) {
  const [height, setHeight] = useState(save.userProfile?.height?.toString() || '');
  const [weight, setWeight] = useState('');
  const [targetWeight, setTargetWeight] = useState(save.userProfile?.targetWeight?.toString() || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  if (!isOpen) return null;

  const isFirstTime = !save.userProfile;

  const handleSave = () => {
    if (!height || !weight) return alert('请填写身高和当前体重');
    
    const h = Number(height);
    const w = Number(weight);
    const tw = targetWeight ? Number(targetWeight) : undefined;
    
    const newProfile: UserProfile = {
      height: h as number, // 👈 核心修复：强制断言
      targetWeight: tw,
      weights: [...(save.userProfile?.weights || [])]
    };

    const oldWeightRecord = newProfile.weights[newProfile.weights.length - 1];
    const oldWeight = oldWeightRecord ? oldWeightRecord.weight : 0;

    const existingIdx = newProfile.weights.findIndex(r => r.date === date);
    if (existingIdx >= 0) {
      newProfile.weights[existingIdx].weight = w;
    } else {
      newProfile.weights.push({ date, weight: w });
    }

    newProfile.weights.sort((a, b) => a.date.localeCompare(b.date));

    let finalSave = { ...save, userProfile: newProfile };
    let xpGained = 0;

    if (oldWeight > 0 && w < oldWeight) {
      const diff = oldWeight - w;
      xpGained = Math.min(500, Math.floor(diff * 100)); 
      const times = Math.floor(xpGained / 5);
      for(let i=0; i<times; i++) {
        finalSave = award(finalSave, 'care', date, Date.now() + i).save;
      }
      alert(`🎉 太棒了！成功减重 ${diff.toFixed(1)} kg，获得 ${xpGained} 点额外经验奖励！`);
    } else {
      alert('记录成功！');
    }

    repository.write(finalSave);
    onClose();
  };

  const handleDelete = (e: React.MouseEvent, delDate: string) => {
    e.stopPropagation();
    if (!confirm('确定要删除这条体重记录吗？')) return;

    const newWeights = save.userProfile?.weights.filter(w => w.date !== delDate) || [];
    const newProfile = { ...save.userProfile, weights: newWeights };
    repository.write({ ...save, userProfile: newProfile });

    if (currentViewDate === delDate) {
      if (newWeights.length > 0) {
        onSelectDate(newWeights[newWeights.length - 1].date);
      } else {
        onSelectDate('');
      }
    }
  };

  const history = save.userProfile?.weights ? [...save.userProfile.weights].reverse() : [];

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', width: '420px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
        <button type="button" aria-label="关闭身体数据" onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
        
        <h2 style={{ margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px', color: '#be185d' }}>
          <Activity size={24} /> {isFirstTime ? '欢迎来到 FitMate' : '身体数据'}
        </h2>
        
        <p style={{ fontSize: '12px', color: '#666', marginBottom: '16px' }}>
          记录你的体重，减重可获得经验。达成目标体重，即可点亮超级大星星！
        </p>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
          <label className="field" style={{ flex: 1 }}>
            身高 (cm)
            <input type="number" value={height} onChange={e => setHeight(e.target.value)} placeholder="170" style={{ width: '100%', padding: '8px', marginTop: '4px' }} />
          </label>
          <label className="field" style={{ flex: 1 }}>
            当前体重 (kg)
            <input type="number" value={weight} onChange={e => setWeight(e.target.value)} placeholder="60" style={{ width: '100%', padding: '8px', marginTop: '4px' }} />
          </label>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
          <label className="field" style={{ flex: 1 }}>
            🎯 目标体重 (kg) 
            <input type="number" value={targetWeight} onChange={e => setTargetWeight(e.target.value)} placeholder="选填，如：50" style={{ width: '100%', padding: '8px', marginTop: '4px', borderColor: '#be185d' }} />
          </label>
          <label className="field" style={{ flex: 1 }}>
            记录日期
            <input type="date" value={date} max={new Date().toISOString().split('T')[0]} onChange={e => setDate(e.target.value)} style={{ width: '100%', padding: '8px', marginTop: '4px' }} />
          </label>
        </div>

        <button onClick={handleSave} className="primary" style={{ width: '100%', padding: '12px', marginBottom: '24px' }}>
          <Scale size={18} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} /> 保存记录
        </button>

        {history.length > 0 && (
          <div style={{ flex: 1, overflowY: 'auto', borderTop: '1px solid #eee', paddingTop: '16px' }}>
            <h3 style={{ fontSize: '14px', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '6px', color: '#666' }}>
              <History size={16} /> 历史记录
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {history.map((h, i) => (
                <div 
                  key={i} 
                  onClick={() => {
                    onSelectDate(h.date);
                    onClose();
                  }}
                  style={{ 
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', 
                    backgroundColor: currentViewDate === h.date ? '#fce7f3' : '#f9fafb', 
                    border: currentViewDate === h.date ? '1px solid #be185d' : '1px solid #f3f4f6',
                    borderRadius: '8px', cursor: 'pointer', fontSize: '14px'
                  }}
                >
                  <span style={{ color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={14} /> {h.date}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <strong style={{ color: save.userProfile?.targetWeight && h.weight <= save.userProfile.targetWeight ? '#f59e0b' : '#be185d' }}>
                      {h.weight} kg {save.userProfile?.targetWeight && h.weight <= save.userProfile.targetWeight ? '🎯' : ''}
                    </strong>
                    <button 
                      onClick={(e) => handleDelete(e, h.date)}
                      style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}