'use client';
import { useState } from 'react';
import Image from 'next/image';
import {photoError, photoTypes} from '@/lib/food-photo';
import {useAiStatus} from './use-ai-status';
import { Upload, Calendar, Target, Sparkles, LoaderCircle } from 'lucide-react';
import { Heading, SectionTitle, IconTile } from './ui';

export function PlanPage() {
  const ai = useAiStatus('/api/plan');
  const [image, setImage] = useState<string>('');
  const [need, setNeed] = useState('');
  const [plan, setPlan] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function generate() {
    if (!ai?.enabled || busy) return;
    setBusy(true);
    setError('');
    setPlan('');
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image, need })
      });
      const data = await res.json();
      if (res.ok && typeof data.plan === 'string') setPlan(data.plan);
      else setError(data.error || '生成失败');
    } catch {
      setError('请求未能连接 FitMate，请检查本地服务。');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading label="SMART SCHEDULE" title="一周计划生成器" subtitle="传上课表，告诉糯米你的目标，AI 帮你排好时间。" />
      <div className="content-grid">
        {/* 左侧：输入区 */}
        <section className="card panel">
          <SectionTitle title="定制你的计划" detail="越详细的需求，生成的计划越准。">
            <IconTile tone="lilac"><Calendar size={19} /></IconTile>
          </SectionTitle>
          
          <div className="form">
            <label className="field">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Target size={16} /> 你的核心需求是什么？
              </div>
              <textarea
                placeholder="例如：我想减脂，每周去三次健身房，每次一小时；平时晚上 8 点后都有空。"
                value={need}
                onChange={e => setNeed(e.target.value)}
                rows={4}
                maxLength={2000}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ddd', resize: 'vertical' }}
              />
            </label>

            <label className="field" style={{ marginTop: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Upload size={16} /> 上传你的课表截图（可选）
              </div>
              <input
                type="file"
                accept={photoTypes.join(',')}
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setError('');
                  setImage('');
                  const problem = photoError(file.type, file.size);
                  if (problem) {
                    setError(problem);
                    e.target.value = '';
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => { if (typeof reader.result === 'string') setImage(reader.result); };
                  reader.onerror = () => setError('无法读取课表截图，请重新选择。');
                  reader.readAsDataURL(file);
                }}
                style={{ padding: '8px', border: '1px dashed #ccc', borderRadius: '8px', width: '100%' }}
              />
              {image && (
                <div style={{ marginTop: '12px' }}>
                  <Image src={image} alt="课表预览" unoptimized width={180} height={100} style={{ objectFit:'contain', borderRadius:'8px' }} />
                </div>
              )}
            </label>

            <p className="field-hint" role="status">{ai === undefined ? '正在检查 AI 配置…' : ai.enabled
              ? '点击生成后，课表截图和你填写的需求会发给已配置的 AI 服务。'
              : ai.error}</p>
            <div style={{ marginTop: '24px' }}>
              <button
                onClick={generate}
                disabled={!ai?.enabled || busy || (!need.trim() && !image)}
                className="primary"
                style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '12px' }}
              >
                {busy ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}
                {busy ? '正在生成计划…' : '开始生成我的专属计划'}
              </button>
            </div>
            {error && <p className="error" role="alert" style={{ marginTop: '12px' }}>{error}</p>}
          </div>
        </section>

        {/* 右侧：结果展示区 */}
        <section className="card panel">
          <SectionTitle title="你的专属计划" detail="根据课表与需求生成的定制方案" />
          {busy ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '300px', color: '#888' }}>
              <LoaderCircle className="spin" size={32} style={{ color: '#be185d', marginBottom: '16px' }} />
              <p>糯米正在分析课表的时间缝隙...</p>
              <p style={{ fontSize: '12px' }}>可能需要 10-20 秒，请稍候</p>
            </div>
          ) : plan ? (
            <div style={{ marginTop: '16px', padding: '20px', backgroundColor: '#fdf2f8', borderRadius: '12px', border: '1px solid #fce7f3', whiteSpace: 'pre-wrap', lineHeight: '1.8', fontSize: '14px' }}>
              {plan}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '300px', color: '#aaa' }}>
              <Calendar size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
              <p>还没有生成计划哦</p>
              <p style={{ fontSize: '12px' }}>在左侧输入需求和课表，让糯米帮你安排吧</p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}