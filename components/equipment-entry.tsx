'use client';

import {useEffect, useRef, useState, type FormEvent} from 'react';
import Image from 'next/image';
import {Camera, Check, Dumbbell, LoaderCircle, Sparkles} from 'lucide-react';
import {gymExercises, readEquipmentMatch, type EquipmentMatch} from '@/lib/exercises';
import {photoError, photoTypes} from '@/lib/food-photo';
import type {ExerciseInput} from '@/lib/types';
import {IconTile, SectionTitle} from './ui';
import {useAiStatus} from './use-ai-status';

function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('image'));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function EquipmentEntry({onSave}:{onSave:(entry:ExerciseInput)=>string | undefined}) {
  const ai = useAiStatus('/api/equipment');
  const [photo, setPhoto] = useState<{file:File; url:string}>();
  const [match, setMatch] = useState<EquipmentMatch>();
  const [project, setProject] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const upload = useRef<AbortController>(undefined);
  const previewUrl = useRef('');
  const picked = gymExercises.find(item => item.id === project);

  useEffect(() => () => {
    upload.current?.abort();
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
  }, []);

  function selectPhoto(file?: File) {
    upload.current?.abort();
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = '';
    setBusy(false);
    setMatch(undefined);
    setProject('');
    setSaved('');
    const problem = file ? photoError(file.type,file.size) : undefined;
    setError(problem ?? '');
    if (!file || problem) {setPhoto(undefined);return;}
    previewUrl.current = URL.createObjectURL(file);
    setPhoto({file,url:previewUrl.current});
  }

  async function identify() {
    if (!photo || busy || !ai?.enabled) return;
    const controller = new AbortController();
    upload.current = controller;
    setBusy(true);
    setError('');
    setSaved('');
    setMatch(undefined);
    setProject('');
    try {
      const image = await readPhoto(photo.file);
      if (controller.signal.aborted) return;
      const response = await fetch('/api/equipment', {
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image}),signal:controller.signal,
      });
      const result = await response.json();
      if (controller.signal.aborted) return;
      const detected = response.ok ? readEquipmentMatch(result) : undefined;
      if (detected) setMatch(detected);
      else setError(typeof result?.error === 'string' ? result.error : '识别失败，请重拍器械或手动记录。');
    } catch {
      if (!controller.signal.aborted) setError('无法读取照片或连接本地服务，请重新尝试。');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function addRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!match || !picked) return;
    const form = new FormData(event.currentTarget);
    const number = (name: string) => {
      const value = form.get(name);
      return typeof value === 'string' && value.trim() ? Number(value) : undefined;
    };
    const entry = {
      activity:picked.name,equipment:match.name,
      minutes:picked.type === 'cardio' ? (number('minutes') ?? 0) : 0,
      ...(picked.type === 'strength'
        ? {weight:number('weight'),sets:number('sets'),reps:number('reps')}
        : {distance:number('distance')}),
    };
    const problem = onSave(entry);
    if (problem) {setError(problem);return;}
    selectPhoto();
    setSaved(`已将「${picked.name}」加入今日活动。`);
  }

  const recommended = match?.exerciseIds.map(id => gymExercises.find(item => item.id === id)).filter(item => item !== undefined) ?? [];

  return <section className="card panel equipment-card">
    <SectionTitle title="拍照识别器械" detail="识别器械后，选你实际做的项目并记入今日活动。">
      <IconTile tone="green"><Dumbbell size={19}/></IconTile>
    </SectionTitle>
    <div className="upload equipment-upload">
      <label className="field"><strong><Camera size={16}/> 拍摄或上传器械照片</strong>
        <input type="file" accept={photoTypes.join(',')} capture="environment" onChange={event => {
          selectPhoto(event.target.files?.[0]);
          event.target.value = '';
        }}/>
      </label>
      <p className="field-hint">JPG、PNG 或 WebP，最大 5 MB。点「识别器械」才会将照片发给你配置的 AI 服务。</p>
      {ai === undefined ? <p role="status" className="field-hint">正在检查 AI 配置…</p>
        : !ai.enabled && <p role="status" className="field-hint">{ai.error ?? '本机未配置 AI 服务。'}也可以在左侧手动添加。</p>}
      {photo && <div className="preview-row">
        <Image className="upload-preview" src={photo.url} unoptimized width={68} height={55} alt="待识别的器械照片"/>
        <button type="button" className="secondary" onClick={identify} disabled={!ai?.enabled || busy}>
          {busy ? <LoaderCircle size={16} className="spin"/> : <Sparkles size={16}/>}
          {busy ? '正在识别…' : match ? '重新识别' : '识别器械'}
        </button>
        <button type="button" className="text-button equipment-clear" onClick={() => selectPhoto()}>移除照片</button>
      </div>}
    </div>
    {match && <form className="form equipment-match" onSubmit={addRecord}>
      <p role="status" className="soft-note">疑似器械：<strong>{match.name}</strong>。请选择你实际完成的项目。</p>
      <label className="field">训练项目
        <select required value={project} onChange={event => {setProject(event.target.value);setError('');}}>
          <option value="">选择项目</option>
          {recommended.length > 0 && <optgroup label="AI 建议">
            {recommended.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </optgroup>}
          <optgroup label={recommended.length > 0 ? '其他项目' : '全部项目'}>
            {gymExercises.filter(item => !match.exerciseIds.includes(item.id)).map(item =>
              <option key={item.id} value={item.id}>{item.name} · {item.category}</option>)}
          </optgroup>
        </select>
      </label>
      {picked?.type === 'strength' && <div key={picked.id} className="equipment-metrics">
        <label className="field">组数<input name="sets" type="number" inputMode="numeric" required min={1} max={1000} placeholder="3"/></label>
        <label className="field">每组次数<input name="reps" type="number" inputMode="numeric" required min={1} max={10000} placeholder="12"/></label>
        <label className="field">重量 (kg)<input name="weight" type="number" inputMode="decimal" min={0} step="any" placeholder="选填"/></label>
      </div>}
      {picked?.type === 'cardio' && <div key={picked.id} className="fields-2">
        <label className="field">时长 (分钟)<input name="minutes" type="number" inputMode="numeric" required min={1} max={1440} placeholder="20"/></label>
        <label className="field">距离 (km)<input name="distance" type="number" inputMode="decimal" min={.01} step="any" placeholder="选填"/></label>
      </div>}
      <button className="primary" disabled={!picked} type="submit"><Check size={16}/> 加入今日活动</button>
    </form>}
    {error && <p className="error equipment-feedback" role="alert">{error}</p>}
    {saved && <p className="soft-note equipment-feedback" role="status">{saved}</p>}
  </section>;
}
