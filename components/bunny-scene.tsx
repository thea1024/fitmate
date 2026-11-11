'use client';

import {useEffect, useRef} from 'react';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {Group, Mesh, SphereGeometry, MathUtils, OrthographicCamera, Vector3} from 'three';
import type {Pose} from './home';
import type {Outfit} from '@/lib/types';

const sphere = new SphereGeometry(1, 24, 16);
type XYZ = [number,number,number];
function Orb({at, size, color, turn=[0,0,0], shiny=false, shadow=false}:{at:XYZ;size:XYZ;color:string;turn?:XYZ;shiny?:boolean;shadow?:boolean}){
  return <mesh geometry={sphere} position={at} scale={size} rotation={turn} castShadow={shadow}><meshStandardMaterial color={color} roughness={shiny?.25:.88}/></mesh>;
}
function Box({at,size,color}:{at:XYZ;size:XYZ;color:string}){
  return <mesh position={at}><boxGeometry args={size}/><meshStandardMaterial color={color}/></mesh>;
}
function Disc({at,radius,depth,color,scale=[1,1,1]}:{at:XYZ;radius:number;depth:number;color:string;scale?:XYZ}){
  return <mesh position={at} scale={scale} receiveShadow><cylinderGeometry args={[radius,radius,depth,48]}/><meshStandardMaterial color={color} roughness={1}/></mesh>;
}
function Plant({at, scale=1}:{at:XYZ;scale?:number}){
  return <group position={at} scale={scale}>
    <mesh position={[0,.19,0]} castShadow><cylinderGeometry args={[.24,.177,.36,18]}/><meshStandardMaterial color="#c88774" roughness={.87}/></mesh>
    <Disc at={[0,.36,0]} radius={.246} depth={.07} color="#de9a86"/>
    <Disc at={[0,.399,0]} radius={.197} depth={.01} color="#8e6c58"/>
    {[[-.2,.64,.1,-.65],[.19,.69,.03,.64],[-.07,.84,-.1,-.18],[.06,.73,.12,.2],[.24,.51,.03,1.1]].map(([x,y,z,r],i)=>
      <Orb key={i} at={[x,y,z]} size={[.105,.28,.06]} turn={[0,i*.45,-r]} color={['#8d9c64','#a0ac76','#788e60','#b2b98a','#8d9c64'][i]}/>)}
  </group>;
}
function Carrot(){
  return <group rotation={[.34,.1,-.85]} scale={.73}>
    <mesh rotation={[0,0,Math.PI]}><coneGeometry args={[.125,.49,24]}/><meshStandardMaterial color="#ef9a49"/></mesh>
    <Orb at={[0,.22,0]} size={[.125,.07,.125]} color="#ef9a49"/>
    <Orb at={[-.05,.36,0]} size={[.041,.14,.04]} color="#789461" turn={[0,0,.48]}/>
    <Orb at={[.06,.36,0]} size={[.04,.14,.038]} color="#a8b078" turn={[0,0,-.48]}/>
  </group>;
}
function Room(){
  return <group>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.075,0]} receiveShadow><planeGeometry args={[60,55]}/><meshStandardMaterial color="#e7b39c" roughness={1}/></mesh>
    <Box at={[0,3.5,-3.5]} size={[45,7,.11]} color="#f3cabb"/>
    <Box at={[0,.085,-3.425]} size={[45,.17,.12]} color="#f9d6c4"/>
    {Array.from({length:14},(_,i)=><Box key={i} at={[(i-6.5)*.95,-.072,.25]} size={[.009,.002,7.4]} color="#d9a48e"/>)}
    <group position={[-2.55,2.03,-3.36]}>
      <Box at={[0,0,0]} size={[1.72,1.93,.16]} color="#f7e3cd"/>
      <Box at={[0,0,.09]} size={[1.5,1.7,.04]} color="#dce6cf"/>
      <Orb at={[.33,.43,.125]} size={[.26,.26,.02]} color="#fff2bd"/>
      <Orb at={[-.29,-.5,.13]} size={[.46,.21,.018]} color="#c1cdad"/>
      <Orb at={[.30,-.53,.14]} size={[.45,.19,.018]} color="#aabf9b"/>
      <Box at={[0,0,.14]} size={[.055,1.79,.05]} color="#f9e6d1"/>
      <Box at={[0,.05,.14]} size={[1.59,.055,.05]} color="#f9e6d1"/>
      <Box at={[0,-.98,.07]} size={[1.92,.105,.31]} color="#f8dbc4"/>
    </group>
    <group position={[1.6,2.35,-3.37]} rotation={[0,0,.075]}>
      <Box at={[0,0,0]} size={[.66,.8,.11]} color="#bd846f"/>
      <Box at={[0,0,.065]} size={[.56,.70,.025]} color="#fae7d0"/>
      <group position={[0,.01,.094]}><Carrot/></group>
    </group>
    <Disc at={[0,-.038,.12]} radius={1.59} depth={.07} scale={[1,1,.76]} color="#d98e97"/>
    <Disc at={[0,.001,.12]} radius={1.49} depth={.014} scale={[1,1,.76]} color="#efabb1"/>
    {Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return <Orb key={i} at={[Math.cos(a)*1.41,.013,.12+Math.sin(a)*1.41*.76]} size={[.025,.007,.017]} color="#fbd1c7"/>;})}
    <Plant at={[-1.93,0,-1.05]} scale={1.03}/>
    <group position={[1.49,0,-.83]} rotation={[0,-.23,0]}>
      <Orb at={[0,.20,0]} size={[.39,.22,.30]} color="#b4a0c7" shadow/>
      <Orb at={[.09,.38,-.02]} size={[.34,.16,.26]} color="#d3bad5" shadow/>
      <Orb at={[.12,.51,-.025]} size={[.038,.035,.031]} color="#ead6e6"/>
    </group>
  </group>;
}
function Bunny({pose,outfit,reduced}:{pose:Pose;outfit:Outfit;reduced:boolean}){
  const root=useRef<Group>(null);
  const head=useRef<Group>(null);
  const ears=useRef<Group>(null);
  const eyes=useRef<Group>(null);
  const closed=useRef<Group>(null);
  const paws=useRef<Group>(null);
  const snack=useRef<Group>(null);
  const spark=useRef<Group>(null);
  const mouth=useRef<Mesh>(null);
  const anim=useRef({tick:-1,age:0,life:0});
  useFrame((_,delta)=>{
    if(!root.current||!head.current||!ears.current||!eyes.current||!closed.current||!paws.current||!snack.current||!spark.current||!mouth.current)return;
    const a=anim.current;
    const dt=Math.min(delta,.05);
    if(a.tick!==pose.tick){a.tick=pose.tick;a.age=0;}
    a.age+=dt;a.life+=dt;
    const t=a.age, life=a.life, m=pose.motion, sleeping=m==='sleep', eating=m==='eat'&&t<2.45, hopping=(m==='jump'||m==='celebrate'||m==='pet')&&t<1.55;
    const celebrate=m==='celebrate'&&t<1.55;
    const jumps=m==='pet'?1:2;
    const bounce=hopping&&!reduced?Math.abs(Math.sin(Math.PI*t/1.55*jumps))*(m==='pet'?.22:.51):0;
    const chew=eating&&!reduced?Math.sin(t*21):0;
    root.current.position.y=bounce;
    root.current.rotation.z=MathUtils.damp(root.current.rotation.z,sleeping?-.19:hopping&&!reduced?Math.sin(t*11)*.12:0,9,dt);
    root.current.scale.y=MathUtils.damp(root.current.scale.y,sleeping?.73:1+(reduced?0:Math.sin(life*2.9)*.012),9,dt);
    head.current.rotation.x=MathUtils.damp(head.current.rotation.x,sleeping?.12:eating?.12+chew*.045:0,10,dt);
    head.current.rotation.y=reduced?0:Math.sin(life*1.15)*.07;
    ears.current.rotation.x=sleeping?-.23:hopping&&!reduced?Math.sin(t*15)*.13:0;
    const blink=life%4.2>4.05&&!reduced;
    eyes.current.visible=!sleeping&&!blink;
    closed.current.visible=sleeping||blink;
    paws.current.position.y=MathUtils.damp(paws.current.position.y,eating?.2+chew*.024:celebrate?.27:0,10,dt);
    paws.current.rotation.x=eating?-.13:0;
    mouth.current.scale.y=eating?.022+(chew+1)*.016:.015;
    snack.current.visible=eating;
    snack.current.scale.setScalar(eating?Math.max(.28,1-t*.28):1);
    spark.current.visible=celebrate;
    spark.current.rotation.z=reduced?0:t*.22;
  });
  const fur=outfit==='lilac'?'#e5d1ef':'#fff1dc';
  const belly=outfit==='lilac'?'#f0e2f7':'#fff9ec';
  return <group ref={root} position={[0,0,.2]} rotation={[0,.13,0]}>
    <Orb at={[.42,.37,-.46]} size={[.29,.27,.25]} color={belly} shadow/>
    <Orb at={[0,.64,0]} size={[.61,.65,.48]} color={fur} shadow/>
    <Orb at={[0,.55,.33]} size={[.425,.44,.17]} color={belly}/>
    {[-1,1].map(s=><group key={s}>
      <Orb at={[s*.37,.19,.27]} size={[.28,.176,.405]} color={fur} turn={[0,s*.22,0]} shadow/>
      <Orb at={[s*.40,.22,.578]} size={[.116,.065,.084]} color="#f2c4ba" turn={[0,s*.2,0]}/>
    </group>)}
    <group ref={paws}>{[-1,1].map(s=><Orb key={s} at={[s*.405,.70,.34]} size={[.178,.28,.192]} turn={[.42,0,-s*.34]} color={fur} shadow/>)}</group>
    {outfit==='bow'&&<group position={[0,1.03,.49]}>
      <Orb at={[-.145,0,0]} size={[.167,.105,.068]} color="#cf6d89" turn={[0,0,-.30]}/>
      <Orb at={[.145,0,0]} size={[.167,.105,.068]} color="#cf6d89" turn={[0,0,.30]}/>
      <Orb at={[0,0,.06]} size={[.075,.085,.052]} color="#ec91a6"/>
    </group>}
    <group ref={head} position={[0,1.43,.07]}>
      <group ref={ears}>
        {[-1,1].map(s=><group key={s} position={[s*.37,.59,-.05]} rotation={[s===1?.05:-.105,0,-s*.23]}>
          <Orb at={[0,.37,0]} size={[.214,s===1?.65:.58,.188]} color={fur} shadow/>
          <Orb at={[0,.43,.108]} size={[.123,s===1?.473:.414,.093]} color="#efaebc"/>
        </group>)}
      </group>
      <Orb at={[0,0,0]} size={[.758,.615,.556]} color={fur} shadow/>
      {[-1,1].map(s=><group key={s}>
        <Orb at={[s*.49,-.146,.383]} size={[.147,.073,.043]} color="#efaeba" turn={[0,s*.64,-s*.09]}/>
        <Orb at={[s*.114,-.129,.474]} size={[.167,.117,.104]} color={belly}/>
      </group>)}
      <group ref={eyes}>{[-1,1].map(s=><group key={s} position={[s*.304,.015,.495]} rotation={[0,s*.34,0]}>
        <Orb at={[0,0,0]} size={[.084,.111,.046]} color="#392c32" shiny/>
        <Orb at={[-.022,.035,.041]} size={[.023,.025,.012]} color="#fffdf6"/>
        <Orb at={[.028,-.035,.037]} size={[.011,.012,.008]} color="#dbafb2"/>
      </group>)}</group>
      <group ref={closed} visible={false}>{[-1,1].map(s=><Orb key={s} at={[s*.306,.009,.509]} size={[.083,.019,.019]} color="#6a4950" turn={[0,s*.32,s*.10]}/>)}</group>
      <Orb at={[0,-.083,.571]} size={[.066,.043,.042]} color="#d48296" shiny/>
      <mesh ref={mouth} geometry={sphere} position={[0,-.175,.567]} scale={[.046,.015,.017]}><meshStandardMaterial color="#9c6670"/></mesh>
    </group>
    <group ref={snack} position={[0,.99,.72]} visible={false}><Carrot/></group>
    <group ref={spark} position={[0,1.58,.09]} visible={false}>
      {[[-.99,.13,.02],[.95,.44,-.06],[-.78,.76,.02],[1.08,-.26,.07]].map(([x,y,z],i)=><mesh key={i} position={[x,y,z]} scale={i===1?.13:.085} rotation={[.3,.2,.2]}><octahedronGeometry/><meshStandardMaterial color={i%2?'#ffc66f':'#e98caa'} emissive={i%2?'#e6a74e':'#d26488'} emissiveIntensity={.45}/></mesh>)}
    </group>
  </group>;
}
function frameCamera(camera:OrthographicCamera,width:number,height:number){
  camera.position.set(1.45,3.24,10);
  camera.lookAt(new Vector3(0,1.52,0));
  camera.zoom=Math.min(width/4.0,height/3.99);
  camera.updateProjectionMatrix();
}
function Camera(){
  const {camera,size}=useThree();
  useEffect(()=>{
    if(camera instanceof OrthographicCamera)frameCamera(camera,size.width,size.height);
  },[camera,size.width,size.height]);
  return null;
}
export default function BunnyScene({pose,outfit,active,reduced,onContextLost}:{pose:Pose;outfit:Outfit;active:boolean;reduced:boolean;onContextLost:()=>void}){
  return <Canvas className="scene-wrap" aria-hidden="true" orthographic shadows dpr={[1,1.5]} frameloop={active?'always':'never'}
    gl={{antialias:true,powerPreference:'low-power',alpha:false}} camera={{near:.1,far:42,position:[1.45,3.24,10]}}
    onCreated={({gl})=>{gl.domElement.addEventListener('webglcontextlost',onContextLost,{once:true});}}>
    <color attach="background" args={['#f3cabb']}/>
    <hemisphereLight args={['#fff5df','#c59293',2.05]}/>
    <directionalLight castShadow position={[-3.8,6,4.5]} intensity={2.25} color="#fff0de" shadow-mapSize={[512,512]} shadow-camera-left={-4.6} shadow-camera-right={4.6} shadow-camera-top={4.5} shadow-camera-bottom={-4.5} shadow-normalBias={.028} shadow-radius={3}/>
    <directionalLight position={[2,3,-2]} intensity={.8} color="#ffe5ec"/>
    <Room/><Bunny pose={pose} outfit={outfit} reduced={reduced}/><Camera/>
  </Canvas>;
}
