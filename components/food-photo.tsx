'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ImagePlus, LoaderCircle, Sparkles } from 'lucide-react';
import { photoError, photoTypes, type Estimate } from '@/lib/food-photo';
import type {ClientAiStatus} from './use-ai-status';

export function FoodPhoto({onEstimate, ai}: {onEstimate: (results: Estimate[]) => void; ai?: ClientAiStatus}) {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController>(undefined);
  const objectUrl = useRef('');

  useEffect(() => () => {
    request.current?.abort();
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);

  function select(next?: File) {
    request.current?.abort();
    setBusy(false);
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = '';

    const problem = next && photoError(next.type, next.size);
    if (problem) {
      setError(problem);
      setFile(undefined);
      setPreview('');
      return;
    }

    setError('');
    if (next) objectUrl.current = URL.createObjectURL(next);
    setPreview(objectUrl.current);
    setFile(next);
  }

  async function identify() {
    if (!file || busy || !ai?.enabled) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError('');
    setBusy(true);

    try {
      // 【注意这里】直接发送 File 对象，不要转 JSON！
      const response = await fetch('/api/food', {
        method: 'POST',
        headers: { 'Content-Type': file.type },
        body: file,
        signal: controller.signal
      });
      
      const body = await response.json();
      if (controller.signal.aborted) return;

      if (!response.ok) {
        setError(typeof body.error === 'string' ? body.error : '视觉服务暂时不可用');
        return;
      }

      // 接收数组
      if (Array.isArray(body) && body.length > 0) {
        onEstimate(body);
      } else if (body && typeof body === 'object' && body.name) {
        onEstimate([body]);
      } else {
        setError('没有可用的估计，请手动记录。');
      }
    } catch {
      if (!controller.signal.aborted) {
        setError('请求未能连接 FitMate，仍可手动记录。');
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <div className="upload">
    <strong><ImagePlus size={16}/> 食物照片（可选）</strong>
    <p className="field-hint" role="status">{ai === undefined ? '正在检查 AI 配置…' : ai.enabled
      ? '点击识别后，照片才会发给已配置的 AI 服务。请核对识别结果。'
      : `手动记录模式 · ${ai.error ?? '本机尚未配置 AI。'}`}</p>
    <input type="file" aria-label="选择食物照片" accept={photoTypes.join(',')} onChange={e=>{select(e.target.files?.[0]);e.target.value='';}}/>
    <p className="field-hint">JPG、PNG 或 WebP，最大 5 MB。照片不会存入日记。</p>
    {preview && <div className="preview-row"><Image className="upload-preview" src={preview} unoptimized width={68} height={55} alt="所选食物照片" onError={()=>setError('这张照片无法预览，请尝试其他图片。')}/>{ai?.enabled&&<button type="button" className="secondary" disabled={busy} onClick={identify}>{busy?<LoaderCircle className="spin" size={16}/>:<Sparkles size={16}/>} {busy?'正在识别…':'识别这张照片'}</button>}<button className="secondary" type="button" onClick={()=>select()}>移除照片</button></div>}
    {error&&<p className="error" role="alert">{error}</p>}
  </div>;
}