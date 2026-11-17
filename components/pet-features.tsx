'use client';
import {useMemo, type RefObject} from 'react';
import {CatmullRomCurve3, Color, Float32BufferAttribute, Group, MathUtils, SphereGeometry, TubeGeometry, Vector3} from 'three';
import {Orb, type XYZ} from './pet-orb';
import type {PetType} from '@/lib/pets';
// A continuous shell with a scooped pink front and a rolled, outward-facing rim.
function makeFloppyEar() {
  const outline = new CatmullRomCurve3([
    new Vector3(.960,.526,.24), new Vector3(.914,.582,.21), new Vector3(.803,.629,.135),
    new Vector3(.697,.703,.093), new Vector3(.593,.684,.045), new Vector3(.491,.584,.029),
    new Vector3(.428,.441,.033), new Vector3(.482,.334,.076), new Vector3(.596,.319,.112),
    new Vector3(.761,.358,.148), new Vector3(.899,.430,.188),
  ], true);
  const geometry = new SphereGeometry(1, 64, 40);
  const vertices = geometry.attributes.position;
  const colors: number[] = [];
  const rim = new Color('#fffaf7');
  const inner = new Color('#df828f');
  const point = new Vector3();
  const tint = new Color();

  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), depth = vertices.getZ(i);
    const radius = Math.hypot(x, y);
    const angle = (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI);
    outline.getPoint(angle / (2 * Math.PI), point);
    const front = Math.max(0, depth);
    const scoop = .108 * front * front;
    const lip = .078 * Math.exp(-Math.pow((radius - .83) / .16, 2)) * (.42 + .58 * Math.max(0, Math.sin(angle)));
    const height = .498 + (point.y - .498) * radius;
    const forward = .118 + (point.z - .118) * radius + .116 * depth - scoop + lip;
    vertices.setXYZ(i, .654 + (point.x - .654) * radius, height, forward);

    const cavity = MathUtils.smoothstep(depth, .15, .48)
      * (1 - MathUtils.smoothstep(radius, .54, .88));
    tint.copy(rim).lerp(inner, cavity * .92);
    colors.push(tint.r, tint.g, tint.b);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
const floppyEar = makeFloppyEar();

function PigEars({color}:{color:string}) {
  return <>{[-1, 1].map(side => (
    <mesh key={side} geometry={floppyEar} scale={[side,1,1]} castShadow>
      <meshStandardMaterial color={color} vertexColors roughness={.76}/>
    </mesh>
  ))}</>;
}

function makeHorn(side: number) {
  const curve = new CatmullRomCurve3([
    new Vector3(side * .48, .43, -.08),
    new Vector3(side * .64, .65, -.075),
    new Vector3(side * .83, .64, -.04),
    new Vector3(side * .94, .49, .035),
    new Vector3(side * .92, .36, .135),
    new Vector3(side * .84, .32, .18),
  ]);
  const segments = 28;
  const sides = 10;
  const tube = new TubeGeometry(curve, segments, .145, sides);
  const vertices = tube.attributes.position;
  const point = new Vector3();
  for (let ring = 0; ring <= segments; ring++) {
    const progress = ring / segments;
    const center = curve.getPointAt(progress);
    const taper = Math.sqrt(1 - progress) * (.97 + .035 * Math.cos(progress * 14 * Math.PI)) + .025;
    for (let j = 0; j <= sides; j++) {
      const i = ring * (sides + 1) + j;
      point.fromBufferAttribute(vertices, i).sub(center).multiplyScalar(taper).add(center);
      vertices.setXYZ(i, point.x, point.y, point.z);
    }
  }
  tube.computeVertexNormals();
  tube.computeBoundingSphere();
  return tube;
}
const horns = [makeHorn(-1), makeHorn(1)];

function SheepHorns() {
  return <>{horns.map((horn, i) => (
    <mesh key={i} geometry={horn} castShadow>
      <meshStandardMaterial color="#c69a6c" roughness={.88} />
    </mesh>
  ))}</>;
}

export function AnimalEars({type,color}:{type:PetType;color:string}) {
  if (type === 'pig') return <PigEars color={color} />;
  const sheep = type === 'sheep';
  return <>{[-1, 1].map(side => (
    <group key={side} position={[side * (sheep ? .68 : .47), sheep ? .24 : .53, -.03]}
      rotation={[0, 0, side * (sheep ? 1.1 : -.35)]}>
      <Orb at={[0,0,0]} size={sheep ? [.18,.30,.14] : [.23,.23,.16]} color={color} />
      <Orb at={[0,0,.12]} size={sheep ? [.095,.19,.035] : [.14,.14,.055]} color="#e9adab" />
    </group>
  ))}</>;
}

function muzzleLine(points: XYZ[], radius: number) {
  return new TubeGeometry(new CatmullRomCurve3(points.map(point => new Vector3(...point))), 12, radius, 8);
}
const noseSplit = muzzleLine([[0,-.005,.11],[0,-.041,.114],[0,-.061,.108]], .011);
const smile = muzzleLine([[-.104,-.047,.092],[-.063,-.083,.102],[0,-.073,.108],[.063,-.083,.102],[.104,-.047,.092]], .014);

export function SheepMuzzle({mouth}:{mouth:RefObject<Group | null>}) {
  return <group position={[0,-.145,.501]}>
    <Orb at={[0,0,.016]} size={[.234,.156,.099]} color="#f5ddc2" />
    {[-1,1].map(side => <Orb key={side} at={[side*.035,.045,.101]} size={[.04,.026,.02]}
      turn={[0,0,side*.32]} color="#ad7572" />)}
    <mesh geometry={noseSplit}><meshStandardMaterial color="#935f62" /></mesh>
    <group ref={mouth}>
      <mesh geometry={smile}><meshStandardMaterial color="#935f62" /></mesh>
      {[-1,1].map(side => <Orb key={side} at={[side*.104,-.047,.092]} size={[.014,.014,.014]} color="#935f62" />)}
    </group>
  </group>;
}

export function AnimalDetails({type}:{type:PetType}) {
  return <>
    {type==='pig'&&<group position={[0,-.095,.57]}>
      <Orb at={[0,-.035,-.027]} size={[.247,.139,.094]} color="#f8c8c2"/>
      <Orb at={[0,0,.014]} size={[.213,.135,.108]} color="#f2a1aa"/>
      {[-1,1].map(side => <Orb key={side} at={[side*.077,.002,.109]} size={[.027,.036,.012]}
        turn={[0,side*.15,-side*.08]} color="#a55062"/>)}
    </group>}
    {type === 'sheep' && <>
      <SheepHorns />
      {Array.from({length: 7}, (_, i) => {
        const angle = i * Math.PI / 6;
        return <Orb key={i} at={[Math.cos(angle)*.51,.31+Math.sin(angle)*.28,.15]} size={[.215,.203,.32]} color="#fff5e5" />;
      })}
    </>}
    {type==='tiger'&&<>
      {[-1,0,1].map(s=><Orb key={s} at={[s*.17,.36,.45]} size={[.045,.12,.03]} turn={[0,s*.2,s*.22]} color="#936647"/>)}
      {[-1,1].map(s=><group key={s}>
        <Orb at={[s*.60,.05,.32]} size={[.12,.032,.035]} turn={[0,s*.6,s*.25]} color="#936647"/>
        <Orb at={[s*.59,-.045,.34]} size={[.105,.025,.03]} turn={[0,s*.6,s*.35]} color="#936647"/>
      </group>)}
    </>}
  </>;
}
export function AnimalTail({type,color}:{type:PetType;color:string}){
  const curve=useMemo(()=>new CatmullRomCurve3(type==='pig'?Array.from({length:25},(_,i)=>{const t=i/24*Math.PI*3;return new Vector3(.46+i*.012,.47+Math.sin(t)*.10,-.33+Math.cos(t)*.1);}):[
    new Vector3(.40,.36,-.35),new Vector3(.73,.32,-.39),new Vector3(.92,.48,-.35),new Vector3(.91,.71,-.3),
  ]),[type]);
  if(type==='sheep')return <Orb at={[.47,.38,-.35]} size={[.21,.22,.24]} color="#fff5e5"/>;
  return <group><mesh castShadow><tubeGeometry args={[curve,32,type==='pig'?.037:.09,8,false]}/><meshStandardMaterial color={color} roughness={.85}/></mesh>
    {type==='tiger'&&<><Orb at={[.91,.71,-.3]} size={[.095,.11,.095]} color="#936647"/>{[-1,1].map(s=><Orb key={s} at={[s*.52,.67,.22]} size={[.045,.16,.05]} turn={[0,0,s*.3]} color="#936647"/>)}</>}
  </group>;
}
