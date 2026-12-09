import {DatabaseSync} from 'node:sqlite';
import {createHash, randomBytes} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fresh, progress, restore} from '../domain';
import {petProfile} from '../pets';
import {companionDay, demoPeople, isDemoId, type CompanionMe, type CompanionState, type DemoId, type FriendDay} from '../companions';
import type {Save} from '../types';

export class CompanionError extends Error {
  constructor(public status:number,message:string){super(message);}
}
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
const HOUR=3_600_000;
type UserRow={id:DemoId; name:string; save:string; revision:number; food:number; exercise:number; updated_at:number};
type InviteRow={owner:DemoId; expires_at:number; used_by:DemoId|null};

export function demoSave(id:DemoId,at:number):Save {
  const day=companionDay(at);
  const amu=id==='amu';
  const yesterday=companionDay(at-24*HOUR);
  const save:Save={...fresh(),pet:{type:amu?'pig':'bunny',name:amu?'蜜桃':'糯米'},
    foods:[
      {id:`${id}-breakfast`,day,at:at-2000,name:amu?'全麦三明治与牛奶':'燕麦酸奶与香蕉',meal:'早餐',kcal:amu?420:380,estimated:true},
      {id:`${id}-lunch`,day,at:at-1000,name:amu?'番茄鸡蛋面':'鸡肉蔬菜饭',meal:'午餐',kcal:amu?560:620,estimated:true},
      {id:`${id}-yesterday`,day:yesterday,at:at-24*HOUR,name:'昨日示例晚餐',meal:'晚餐',kcal:580},
    ],
    exercises:[{id:`${id}-walk`,day,at,activity:amu?'瑜伽':'散步',minutes:amu?25:30,kcal:amu?85:100}],
    awards:[{kind:'food',day,at},{kind:'exercise',day,at},{kind:'care',day,at}],outfit:'bow',
  };
  return save;
}

export class CompanionStore {
  readonly db:DatabaseSync;
  constructor(path:string,private readonly now:()=>number=Date.now){
    if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});
    this.db=new DatabaseSync(path);
    this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS companion_users (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, save TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1, food INTEGER NOT NULL DEFAULT 0,
        exercise INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS companion_sessions (
        token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES companion_users(id), expires_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS companion_invites (
        code_hash TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES companion_users(id),
        expires_at INTEGER NOT NULL, used_by TEXT REFERENCES companion_users(id));
      CREATE TABLE IF NOT EXISTS companion_friends (
        low_id TEXT NOT NULL REFERENCES companion_users(id), high_id TEXT NOT NULL REFERENCES companion_users(id),
        created_at INTEGER NOT NULL, PRIMARY KEY(low_id,high_id), CHECK(low_id < high_id));
      CREATE TABLE IF NOT EXISTS companion_cheers (
        sender TEXT NOT NULL, receiver TEXT NOT NULL, day TEXT NOT NULL,
        PRIMARY KEY(sender,receiver,day));
      CREATE TABLE IF NOT EXISTS companion_limits (
        user_id TEXT PRIMARY KEY, started_at INTEGER NOT NULL, count INTEGER NOT NULL);
    `);
    const at=this.now();
    const seed=this.db.prepare('INSERT OR IGNORE INTO companion_users(id,name,save,updated_at) VALUES(?,?,?,?)');
    for(const user of demoPeople)seed.run(user.id,user.name,JSON.stringify(demoSave(user.id,at)),at);
  }
  close(){this.db.close();}
  private atomic<T>(run:()=>T):T {
    this.db.exec('BEGIN IMMEDIATE');
    try{const value=run();this.db.exec('COMMIT');return value;}
    catch(error){this.db.exec('ROLLBACK');throw error;}
  }
  private row(id:DemoId):UserRow {
    const row=this.db.prepare('SELECT * FROM companion_users WHERE id=?').get(id) as UserRow|undefined;
    if(!row)throw new CompanionError(404,'找不到这个演示用户。');
    return row;
  }
  private pair(a:string,b:string){return [a,b].sort() as [string,string];}
  private requireFriend(a:DemoId,b:DemoId){
    const [low,high]=this.pair(a,b);
    if(!this.db.prepare('SELECT 1 FROM companion_friends WHERE low_id=? AND high_id=?').get(low,high))
      throw new CompanionError(403,'你们还不是好友，或好友关系已解除。');
  }
  login(id:unknown){
    if(!isDemoId(id))throw new CompanionError(400,'请选择小禾或阿沐。');
    const at=this.now();
    this.db.prepare('DELETE FROM companion_sessions WHERE expires_at<=?').run(at);
    const token=randomBytes(32).toString('base64url');
    this.db.prepare('INSERT INTO companion_sessions VALUES(?,?,?)').run(hash(token),id,at+24*HOUR);
    return {token,...this.state(id)};
  }
  authenticate(token:string|null):DemoId {
    if(!token||token.length>128)throw new CompanionError(401,'请重新选择演示用户。');
    const row=this.db.prepare('SELECT user_id FROM companion_sessions WHERE token_hash=? AND expires_at>?')
      .get(hash(token),this.now()) as {user_id:DemoId}|undefined;
    if(!row)throw new CompanionError(401,'演示会话已过期，请重新选择用户。');
    return row.user_id;
  }
  me(id:DemoId):CompanionMe {
    const row=this.row(id);
    return {id,name:row.name,save:restore(JSON.parse(row.save)).save,revision:row.revision,
      sharing:{food:!!row.food,exercise:!!row.exercise},updatedAt:row.updated_at};
  }
  state(id:DemoId):CompanionState {
    const rows=this.db.prepare('SELECT low_id,high_id FROM companion_friends WHERE low_id=? OR high_id=?')
      .all(id,id) as {low_id:DemoId;high_id:DemoId}[];
    return {me:this.me(id),day:companionDay(this.now()),friends:rows.map(row=>this.friendDay(id,row.low_id===id?row.high_id:row.low_id))};
  }
  friendDay(viewer:DemoId,id:DemoId):FriendDay {
    this.requireFriend(viewer,id);
    const user=this.me(id), day=companionDay(this.now());
    const cheer=this.db.prepare('SELECT 1 FROM companion_cheers WHERE sender=? AND receiver=? AND day=?').get(viewer,id,day);
    const count=this.db.prepare('SELECT COUNT(*) AS total FROM companion_cheers WHERE receiver=? AND day=?').get(id,day) as {total:number};
    return {id,name:user.name,pet:petProfile(user.save.pet),outfit:user.save.outfit,xp:progress(user.save).total,
      day,sharing:user.sharing,foods:user.sharing.food?user.save.foods.filter(f=>f.day===day):[],
      exercises:user.sharing.exercise?user.save.exercises.filter(e=>e.day===day):[],
      updatedAt:user.updatedAt,cheered:!!cheer,cheersReceived:count.total};
  }
  setSharing(id:DemoId,value:unknown){
    if(!value||typeof value!=='object'||!('food' in value)||!('exercise' in value)||
      typeof value.food!=='boolean'||typeof value.exercise!=='boolean')throw new CompanionError(400,'请选择饮食和运动的共享范围。');
    this.db.prepare('UPDATE companion_users SET food=?,exercise=?,updated_at=? WHERE id=?')
      .run(Number(value.food),Number(value.exercise),this.now(),id);
  }
  createInvite(id:DemoId,sharing:unknown){
    return this.atomic(()=>{
      this.setSharing(id,sharing);
      this.db.prepare('DELETE FROM companion_invites WHERE owner=? OR expires_at<=?').run(id,this.now());
      const code=randomBytes(6).toString('hex').toUpperCase();
      const expiresAt=this.now()+24*HOUR;
      this.db.prepare('INSERT INTO companion_invites(code_hash,owner,expires_at) VALUES(?,?,?)').run(hash(code),id,expiresAt);
      return {code,expiresAt};
    });
  }
  revokeInvite(id:DemoId){this.db.prepare('DELETE FROM companion_invites WHERE owner=?').run(id);}
  acceptInvite(id:DemoId,raw:unknown,sharing:unknown){
    // Limit attempts before the transaction so invalid attempts are counted too.
    this.limit(id);
    if(typeof raw!=='string'||!/^([A-F0-9]{12})$/i.test(raw.trim()))throw new CompanionError(400,'邀请码无效，请输入 12 位邀请码。');
    return this.atomic(()=>{
      const invite=this.db.prepare('SELECT owner,expires_at,used_by FROM companion_invites WHERE code_hash=?')
        .get(hash(raw.trim().toUpperCase())) as InviteRow|undefined;
      if(!invite||invite.expires_at<=this.now()||invite.used_by)throw new CompanionError(410,'邀请码已失效或已使用，请朋友重新生成。');
      if(invite.owner===id)throw new CompanionError(400,'这是自己的邀请码，请切换到另一位演示用户加入。');
      const [low,high]=this.pair(id,invite.owner);
      if(this.db.prepare('SELECT 1 FROM companion_friends WHERE low_id=? AND high_id=?').get(low,high))
        throw new CompanionError(409,'你们已经是好友啦，直接去小屋看看吧。');
      this.setSharing(id,sharing);
      this.db.prepare('INSERT INTO companion_friends VALUES(?,?,?)').run(low,high,this.now());
      this.db.prepare('UPDATE companion_invites SET used_by=? WHERE code_hash=?').run(id,hash(raw.trim().toUpperCase()));
      return this.state(id);
    });
  }
  private limit(id:DemoId){
    const now=this.now();
    const row=this.db.prepare('SELECT started_at,count FROM companion_limits WHERE user_id=?').get(id) as {started_at:number;count:number}|undefined;
    if(!row||now-row.started_at>=60_000)this.db.prepare('INSERT OR REPLACE INTO companion_limits VALUES(?,?,1)').run(id,now);
    else {
      if(row.count>=12)throw new CompanionError(429,'尝试次数较多，请一分钟后再试。');
      this.db.prepare('UPDATE companion_limits SET count=count+1 WHERE user_id=?').run(id);
    }
  }
  removeFriend(id:DemoId,friend:unknown){
    if(!isDemoId(friend)||friend===id)throw new CompanionError(400,'请选择有效的好友。');
    return this.atomic(()=>{
      this.requireFriend(id,friend);
      const [low,high]=this.pair(id,friend);
      this.db.prepare('DELETE FROM companion_friends WHERE low_id=? AND high_id=?').run(low,high);
      // Removing a friendship revokes old outstanding ways to rejoin as well.
      this.db.prepare('DELETE FROM companion_invites WHERE owner IN (?,?)').run(id,friend);
      return this.state(id);
    });
  }
  cheer(id:DemoId,friend:unknown){
    if(!isDemoId(friend))throw new CompanionError(400,'请选择有效的好友。');
    this.requireFriend(id,friend);
    this.db.prepare('INSERT OR IGNORE INTO companion_cheers VALUES(?,?,?)').run(id,friend,companionDay(this.now()));
  }
  save(id:DemoId,input:unknown,revision:unknown){
    if(!Number.isSafeInteger(revision)||typeof revision!=='number')throw new CompanionError(400,'记录版本无效，请刷新重试。');
    if(!input||typeof input!=='object'||!('version' in input)||input.version!==1||
      !('foods' in input)||!Array.isArray(input.foods)||!('exercises' in input)||!Array.isArray(input.exercises)||
      !('awards' in input)||!Array.isArray(input.awards)||input.foods.length>5000||input.exercises.length>5000||input.awards.length>5000)
      throw new CompanionError(400,'记录格式不正确或超出存档容量。');
    const value=restore(input).save;
    if(value.foods.length!==input.foods.length||value.exercises.length!==input.exercises.length||value.awards.length!==input.awards.length)
      throw new CompanionError(400,'部分记录格式不正确，请检查后重试。');
    delete value.members;
    // Demo sharing never uploads body measurements, even if entered locally.
    delete value.userProfile;
    const result=this.db.prepare('UPDATE companion_users SET save=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?')
      .run(JSON.stringify(value),this.now(),id,revision);
    if(!result.changes)throw new CompanionError(409,'这个用户的记录已在另一窗口更新。请先保存本地副本，再重新载入。');
    return this.me(id);
  }
}

export function demoEnabled(){return process.env.FITMATE_DEMO_MODE==='true'||(process.env.NODE_ENV!=='production'&&process.env.FITMATE_DEMO_MODE!=='false');}
const globalStore=globalThis as typeof globalThis & {fitmateCompanions?:CompanionStore};
export function companionStore(){
  return globalStore.fitmateCompanions??=(new CompanionStore(resolve(/* turbopackIgnore: true */ process.env.FITMATE_COMPANION_DB||'.local/companions.sqlite')));
}
