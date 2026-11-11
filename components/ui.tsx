import type {ReactNode} from 'react';
import {ArrowUpRight, ChevronRight, Sparkles} from 'lucide-react';
export function IconTile({tone='pink',children}:{tone?:string;children:ReactNode}) {
  return <span className={'icon-tile '+tone} aria-hidden="true">{children}</span>;
}
export function Heading({label,title,subtitle}:{label:string;title:string;subtitle:string}){
  return <header className="page-heading"><div className="eyebrow"><Sparkles size={14}/>{label}</div><h1>{title}</h1><p>{subtitle}</p></header>;
}
export function SectionTitle({title,detail,children}:{title:string;detail?:string;children?:ReactNode}){
  return <div className="section-title"><div><h2>{title}</h2>{detail&&<p>{detail}</p>}</div>{children}</div>;
}
export function LinkButton({children,onClick,diagonal=false}:{children:ReactNode;onClick:()=>void;diagonal?:boolean}){
  return <button type="button" className="text-button" onClick={onClick}>{children}{diagonal?<ArrowUpRight size={15}/>:<ChevronRight size={15}/>}</button>;
}
export function Meter({current,max}:{current:number;max:number}){
  return <div className="meter" role="progressbar" aria-label="当前等级经验" aria-valuenow={current} aria-valuemin={0} aria-valuemax={max}><div style={{width:`${Math.min(100,current/max*100)}%`}}/></div>;
}
export function Empty({icon,title,description}:{icon:ReactNode;title:string;description:string}){
  return <div className="empty"><IconTile>{icon}</IconTile><strong>{title}</strong><p>{description}</p></div>;
}
