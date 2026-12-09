import type {Exercise, Food, Save} from './types';

export const demoPeople = [
  {id:'xiaohe', name:'小禾', description:'糯米兔的主人', icon:'🐰'},
  {id:'amu', name:'阿沐', description:'蜜桃猪的主人', icon:'🐷'},
] as const;
export type DemoId = typeof demoPeople[number]['id'];
export type Sharing = {food:boolean; exercise:boolean};
export type CompanionMe = {id:DemoId; name:string; save:Save; revision:number; sharing:Sharing; updatedAt:number};
export type FriendDay = {
  id:DemoId; name:string; pet:NonNullable<Save['pet']>; outfit:Save['outfit']; xp:number;
  day:string; sharing:Sharing; foods:Food[]; exercises:Exercise[]; updatedAt:number;
  cheered:boolean; cheersReceived:number;
};
export type CompanionState = {me:CompanionMe; friends:FriendDay[]; day:string};
export type Invite = {code:string; expiresAt:number};

export function isDemoId(value:unknown):value is DemoId {
  return demoPeople.some(person=>person.id===value);
}

// The shared house uses one explicit calendar boundary on both browser and server.
export function companionDay(at=Date.now()):string {
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(at);
  const part=(name:string)=>parts.find(p=>p.type===name)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
