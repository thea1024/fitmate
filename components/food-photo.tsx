'use client';
import Image from 'next/image';
import {useEffect,useRef,useState} from 'react';
import {ImagePlus, LoaderCircle, Sparkles} from 'lucide-react';
import {photoError, photoTypes, readEstimate, type Estimate} from '@/lib/food-photo';
export function FoodPhoto({onEstimate}: {onEstimate:(result:Estimate)=>void}){
  const [enabled,setEnabled]=useState<boolean>();
  const [file,setFile]=useState<File>();
  const [preview,setPreview]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const request=useRef<AbortController>(undefined);
  const objectUrl=useRef('');
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/food',{signal:controller.signal}).then(r=>r.ok?r.json():{enabled:false}).then(body=>setEnabled(body.enabled===true)).catch(()=>{if(!controller.signal.aborted)setEnabled(false);});
    return ()=>{controller.abort();request.current?.abort();if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);};
  },[]);
  function select(next?:File){
    request.current?.abort();
    setBusy(false);
    if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);
    objectUrl.current='';
    const problem=next&&photoError(next.type,next.size);
    setError(problem??'');
    if(next&&!problem)objectUrl.current=URL.createObjectURL(next);
    setPreview(objectUrl.current);
    setFile(problem?undefined:next);
  }
  async function identify(){
    if(!file||busy||!enabled)return;
    request.current?.abort();
    const controller=new AbortController();
    request.current=controller;
    setError('');setBusy(true);
    try{
      const response=await fetch('/api/food',{method:'POST',body:file,headers:{'Content-Type':file.type},signal:controller.signal});
      const body=await response.json();
      if(controller.signal.aborted)return;
      if(!response.ok){setError(typeof body.error==='string'?body.error:'识别失败，请手动记录。');return;}
      const result=readEstimate(body);
      if(result)onEstimate(result);
      else setError('没有可用的估计，请手动记录。');
    }catch{if(!controller.signal.aborted)setError('未能完成识别，请重试或手动记录。');}
    finally{if(!controller.signal.aborted)setBusy(false);}
  }
  return <div className="upload">
    <strong><ImagePlus size={16}/> 食物照片（可选）</strong>
    <p className="field-hint">{enabled===undefined?'正在检查视觉服务…':enabled?'已配置视觉识别。点击识别才会将照片发给配置的服务；结果需核对。':'手动记录模式 · 未配置视觉服务。照片只在本页预览。'}</p>
    <input type="file" aria-label="选择食物照片" accept={photoTypes.join(',')} onChange={e=>{select(e.target.files?.[0]);e.target.value='';}}/>
    <p className="field-hint">JPG、PNG 或 WebP，最大 5 MB。照片不会存入日记。</p>
    {preview&&<div className="preview-row"><Image className="upload-preview" src={preview} unoptimized width={68} height={55} alt="所选食物照片" onError={()=>setError('这张照片无法预览，请尝试其他图片。')}/>{enabled&&<button type="button" className="secondary" disabled={busy} onClick={identify}>{busy?<LoaderCircle className="spin" size={16}/>:<Sparkles size={16}/>} {busy?'正在识别…':'识别这张照片'}</button>}<button className="secondary" type="button" onClick={()=>select()}>移除照片</button></div>}
    {error&&<p className="error" role="alert">{error}</p>}
  </div>;
}
