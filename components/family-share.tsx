'use client';
import { useState } from 'react';
import { Users, Copy, CheckCircle2, UserPlus } from 'lucide-react';
import { SectionTitle, IconTile } from './ui';

export function FamilyShare({ save, onMerge }: { save: any, onMerge: (data: any) => void }) {
  const [inviteCode, setInviteCode] = useState('');
  const [copied, setCopied] = useState(false);

  // 生成自己的邀请码（把当前数据打包成 Base64）
  const generateCode = () => {
    const myData = {
      name: '糯米的主人', // 这里可以后续换成用户自定义的名字
      outfit: save.outfit,
      foods: save.foods,
      exercises: save.exercises,
      xp: save.awards.length // 简单用奖励数量代替等级
    };
    const code = btoa(encodeURIComponent(JSON.stringify(myData))); // 转码防中文乱码
    setInviteCode(code);
    setCopied(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImport = () => {
    try {
      const decoded = JSON.parse(decodeURIComponent(atob(inviteCode.trim())));
      if (decoded && decoded.foods) {
        onMerge(decoded);
        alert('🎉 邀请成功！你们的数据已合并，开始共同经营小家吧！');
        setInviteCode('');
      } else {
        alert('邀请码格式不正确');
      }
    } catch (e) {
      alert('邀请码无效，请检查是否完整复制');
    }
  };

  return (
    <section className="card panel" style={{ marginTop: '20px' }}>
      <SectionTitle title="共享小家" detail="邀请朋友一起打卡，热量共享，互相监督。">
        <IconTile tone="lilac"><Users size={19} /></IconTile>
      </SectionTitle>

      <div style={{ padding: '0 16px 16px' }}>
        {/* 显示当前成员 */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <span className="mood" style={{ background: '#fdf2f8', color: '#be185d', padding: '4px 12px', borderRadius: '16px' }}>
            👑 你（房主）
          </span>
          {save.members?.map((m: any, i: number) => (
            <span key={i} className="mood" style={{ background: '#f3f4f6', color: '#4b5563', padding: '4px 12px', borderRadius: '16px' }}>
              🤝 {m.name}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          {/* 邀请别人 */}
          <div style={{ flex: 1, minWidth: '250px', border: '1px dashed #ddd', padding: '16px', borderRadius: '8px' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>邀请朋友加入</h4>
            <p style={{ fontSize: '12px', color: '#888', marginBottom: '8px' }}>生成专属邀请码发给朋友。</p>
            {!inviteCode ? (
              <button type="button" onClick={generateCode} className="secondary" style={{ padding: '6px 12px' }}>
                生成我的邀请码
              </button>
            ) : (
              <div>
                <textarea readOnly value={inviteCode} style={{ width: '100%', height: '60px', fontSize: '10px', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }} />
                <button type="button" onClick={copyToClipboard} className="primary" style={{ marginTop: '8px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />} {copied ? '已复制' : '复制邀请码'}
                </button>
              </div>
            )}
          </div>

          {/* 接受邀请 */}
          <div style={{ flex: 1, minWidth: '250px', border: '1px dashed #ddd', padding: '16px', borderRadius: '8px' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>加入朋友的共享小家</h4>
            <p style={{ fontSize: '12px', color: '#888', marginBottom: '8px' }}>把朋友的邀请码粘贴在这里。</p>
            <input
              type="text"
              placeholder="粘贴邀请码..."
              value={inviteCode}
              onChange={e => setInviteCode(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd', marginBottom: '8px' }}
            />
            <button type="button" onClick={handleImport} className="primary" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <UserPlus size={14} /> 加入共享
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}