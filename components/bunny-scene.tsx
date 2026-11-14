// @ts-nocheck
'use client';

import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Group, Mesh, SphereGeometry, MathUtils, OrthographicCamera, Vector3 } from 'three';
import type { Pose } from './home';
import type { Outfit } from '@/lib/types';

const sphere = new SphereGeometry(1, 24, 16);
type XYZ = [number, number, number];

function Orb({ at, size, color, turn = [0, 0, 0], shiny = false, shadow = false }: { at: XYZ; size: XYZ; color: string; turn?: XYZ; shiny?: boolean; shadow?: boolean }) {
  return <mesh geometry={sphere} position={at} scale={size} rotation={turn} castShadow={shadow}><meshStandardMaterial color={color} roughness={shiny ? .25 : .88} /></mesh>;
}
function Box({ at, size, color }: { at: XYZ; size: XYZ; color: string }) {
  return <mesh position={at}><boxGeometry args={size} /><meshStandardMaterial color={color} /></mesh>;
}
function Disc({ at, radius, depth, color, scale = [1, 1, 1] }: { at: XYZ; radius: number; depth: number; color: string; scale?: XYZ }) {
  return <mesh position={at} scale={scale} receiveShadow><cylinderGeometry args={[radius, radius, depth, 48]} /><meshStandardMaterial color={color} roughness={1} /></mesh>;
}
function Plant({ at, scale = 1 }: { at: XYZ; scale?: number }) {
  return <group position={at} scale={scale}>
    <mesh position={[0, .19, 0]} castShadow><cylinderGeometry args={[.24, .177, .36, 18]} /><meshStandardMaterial color="#c88774" roughness={.87} /></mesh>
    <Disc at={[0, .36, 0]} radius={.246} depth={.07} color="#de9a86" />
    <Disc at={[0, .399, 0]} radius={.197} depth={.01} color="#8e6c58" />
    {[[-.2, .64, .1, -.65], [.19, .69, .03, .64], [-.07, .84, -.1, -.18], [.06, .73, .12, .2], [.24, .51, .03, 1.1]].map(([x, y, z, r], i) =>
      <Orb key={i} at={[x, y, z]} size={[.105, .28, .06]} turn={[0, i * .45, -r]} color={['#8d9c64', '#a0ac76', '#788e60', '#b2b98a', '#8d9c64'][i]} />)}
  </group>;
}
function Carrot({ scale = 1 }: { scale?: number }) {
  return <group rotation={[.34, .1, -.85]} scale={.73 * scale}>
    <mesh rotation={[0, 0, Math.PI]}><coneGeometry args={[.125, .49, 24]} /><meshStandardMaterial color="#ef9a49" /></mesh>
    <Orb at={[0, .22, 0]} size={[.125, .07, .125]} color="#ef9a49" />
    <Orb at={[-.05, .36, 0]} size={[.041, .14, .04]} color="#789461" turn={[0, 0, .48]} />
    <Orb at={[.06, .36, 0]} size={[.04, .14, .038]} color="#a8b078" turn={[0, 0, -.48]} />
  </group>;
}

// 👇 纯净版动物徽章
function Badge({ type, at }: { type: number, at: XYZ }) {
  const isPink = type % 4 === 0;
  const isYellow = type % 4 === 1;
  const isBlue = type % 4 === 2;
  const isGreen = type % 4 === 3;
  
  const baseColor = isPink ? '#fce7f3' : isYellow ? '#fef9c3' : isBlue ? '#e0f2fe' : '#dcfce7';
  const glowColor = isPink ? '#f472b6' : isYellow ? '#eab308' : isBlue ? '#3b82f6' : '#22c55e';

  return (
    <group position={at}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.06, 32]} />
        <meshStandardMaterial color={baseColor} roughness={0.4} emissive={glowColor} emissiveIntensity={0.15} />
      </mesh>

      <group position={[0, -0.01, 0.04]}>
        {type % 8 === 0 && (
          <>
            <Orb at={[0, 0, 0]} size={[0.08, 0.07, 0.05]} color="#ffffff" shadow />
            <mesh position={[-0.04, 0.08, -0.01]} rotation={[0, 0, 0.2]}><capsuleGeometry args={[0.02, 0.06, 4, 8]} /><meshStandardMaterial color="#ffffff" /></mesh>
            <mesh position={[0.04, 0.08, -0.01]} rotation={[0, 0, -0.2]}><capsuleGeometry args={[0.02, 0.06, 4, 8]} /><meshStandardMaterial color="#ffffff" /></mesh>
            <mesh position={[-0.04, 0.08, 0.01]} rotation={[0, 0, 0.2]}><capsuleGeometry args={[0.01, 0.04, 4, 8]} /><meshStandardMaterial color="#fbcfe8" /></mesh>
            <mesh position={[0.04, 0.08, 0.01]} rotation={[0, 0, -0.2]}><capsuleGeometry args={[0.01, 0.04, 4, 8]} /><meshStandardMaterial color="#fbcfe8" /></mesh>
            <Orb at={[-0.03, 0.02, 0.04]} size={[0.012, 0.016, 0.01]} color="#333" />
            <Orb at={[0.03, 0.02, 0.04]} size={[0.012, 0.016, 0.01]} color="#333" />
          </>
        )}
        {type % 8 === 1 && (
          <>
            <Orb at={[0, 0, 0]} size={[0.09, 0.08, 0.05]} color="#fbcfe8" shadow />
            <mesh position={[-0.06, 0.06, 0]} rotation={[0, 0, 0.4]}><coneGeometry args={[0.02, 0.04, 4]} /><meshStandardMaterial color="#f9a8d4" /></mesh>
            <mesh position={[0.06, 0.06, 0]} rotation={[0, 0, -0.4]}><coneGeometry args={[0.02, 0.04, 4]} /><meshStandardMaterial color="#f9a8d4" /></mesh>
            <mesh position={[0, -0.01, 0.04]} rotation={[Math.PI/2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.02, 16]} /><meshStandardMaterial color="#f472b6" /></mesh>
            <Orb at={[-0.03, 0.02, 0.04]} size={[0.01, 0.012, 0.01]} color="#333" />
            <Orb at={[0.03, 0.02, 0.04]} size={[0.01, 0.012, 0.01]} color="#333" />
          </>
        )}
        {type % 8 === 2 && (
          <>
            <Orb at={[0, 0, 0]} size={[0.08, 0.08, 0.05]} color="#f3f4f6" shadow />
            <Orb at={[-0.04, 0.08, -0.02]} size={[0.035, 0.035, 0.03]} color="#ffffff" />
            <Orb at={[0.04, 0.08, -0.02]} size={[0.035, 0.035, 0.03]} color="#ffffff" />
            <Orb at={[0, 0.1, -0.02]} size={[0.04, 0.04, 0.03]} color="#ffffff" />
            <Orb at={[-0.03, 0.02, 0.04]} size={[0.01, 0.012, 0.01]} color="#333" />
            <Orb at={[0.03, 0.02, 0.04]} size={[0.01, 0.012, 0.01]} color="#333" />
          </>
        )}
        {type % 8 === 3 && (
          <>
            <Orb at={[0, 0, 0]} size={[0.08, 0.07, 0.05]} color="#ffffff" shadow />
            <Orb at={[-0.06, 0.06, 0]} size={[0.025, 0.025, 0.02]} color="#111" />
            <Orb at={[0.06, 0.06, 0]} size={[0.025, 0.025, 0.02]} color="#111" />
            <Orb at={[-0.03, 0.02, 0.02]} size={[0.02, 0.025, 0.015]} color="#111" turn={[0, 0, 0.3]} />
            <Orb at={[0.03, 0.02, 0.02]} size={[0.02, 0.025, 0.015]} color="#111" turn={[0, 0, -0.3]} />
            <Orb at={[-0.03, 0.02, 0.03]} size={[0.008, 0.01, 0.008]} color="#fff" />
            <Orb at={[0.03, 0.02, 0.03]} size={[0.008, 0.01, 0.008]} color="#fff" />
            <Orb at={[0, -0.02, 0.04]} size={[0.012, 0.01, 0.01]} color="#111" />
          </>
        )}
        {type % 8 === 4 && (
          <>
            <Orb at={[0, 0, 0]} size={[0.08, 0.07, 0.05]} color="#fb923c" shadow />
            <mesh position={[-0.06, 0.05, -0.01]} rotation={[0, 0, 0.3]}><coneGeometry args={[0.03, 0.05, 4]} /><meshStandardMaterial color="#fb923c" /></mesh>
            <mesh position={[0.06, 0.05, -0.01]} rotation={[0, 0, -0.3]}><coneGeometry args={[0.03, 0.05, 4]} /><meshStandardMaterial color="#fb923c" /></mesh>
            <Orb at={[0, -0.02, 0.02]} size={[0.05, 0.03, 0.02]} color="#ffffff" />
            <Orb at={[0, -0.03, 0.04]} size={[0.01, 0.008, 0.005]} color="#111" />
            <Orb at={[-0.03, 0.02, 0.04]} size={[0.012, 0.014, 0.01]} color="#333" />
            <Orb at={[0.03, 0.02, 0.04]} size={[0.012, 0.014, 0.01]} color="#333" />
          </>
        )}
        {type % 8 === 5 && (
          <>
            <Orb at={[0, 0, 0]} size={[0.08, 0.07, 0.05]} color="#d97706" shadow />
            <Orb at={[0, -0.02, 0.02]} size={[0.04, 0.04, 0.02]} color="#fef3c7" />
            <mesh position={[0.07, 0.02, -0.03]} rotation={[0, 0, -0.5]} scale={[0.02, 0.08, 0.04]}><sphereGeometry args={[1, 16, 16]} /><meshStandardMaterial color="#d97706" /></mesh>
            <Orb at={[-0.03, 0.02, 0.04]} size={[0.012, 0.014, 0.01]} color="#333" />
            <Orb at={[0.03, 0.02, 0.04]} size={[0.012, 0.014, 0.01]} color="#333" />
            <mesh position={[0, -0.04, 0.04]} scale={[0.015, 0.02, 0.01]}><sphereGeometry args={[1, 8, 8]} /><meshStandardMaterial color="#78350f" /></mesh>
          </>
        )}
        {type % 8 === 6 && (
          <>
            <Orb at={[0, 0, 0]} size={[0.09, 0.08, 0.05]} color="#9ca3af" shadow />
            <Orb at={[-0.07, 0.06, 0]} size={[0.04, 0.04, 0.02]} color="#9ca3af" />
            <Orb at={[0.07, 0.06, 0]} size={[0.04, 0.04, 0.02]} color="#9ca3af" />
            <Orb at={[0, -0.01, 0.04]} size={[0.03, 0.04, 0.03]} color="#374151" />
            <Orb at={[-0.03, 0.02, 0.04]} size={[0.012, 0.014, 0.01]} color="#333" />
            <Orb at={[0.03, 0.02, 0.04]} size={[0.012, 0.014, 0.01]} color="#333" />
          </>
        )}
        {type % 8 === 7 && (
          <>
            <Orb at={[0, 0, 0]} size={[0.08, 0.07, 0.05]} color="#fcd34d" shadow />
            <mesh position={[-0.05, 0.06, -0.01]} rotation={[0, 0, 0.2]}><coneGeometry args={[0.025, 0.04, 4]} /><meshStandardMaterial color="#fcd34d" /></mesh>
            <mesh position={[0.05, 0.06, -0.01]} rotation={[0, 0, -0.2]}><coneGeometry args={[0.025, 0.04, 4]} /><meshStandardMaterial color="#fcd34d" /></mesh>
            <Orb at={[0, -0.02, 0.02]} size={[0.04, 0.03, 0.02]} color="#ffffff" />
            <Orb at={[0, -0.03, 0.04]} size={[0.012, 0.01, 0.008]} color="#111" />
            <Orb at={[-0.03, 0.02, 0.04]} size={[0.012, 0.014, 0.01]} color="#333" />
            <Orb at={[0.03, 0.02, 0.04]} size={[0.012, 0.014, 0.01]} color="#333" />
          </>
        )}
      </group>
    </group>
  );
}

// 👇 终极闪耀大星星（去横线、完美尺寸）
function SuperBadge({ at }: { at: XYZ }) {
  const starRef = useRef<Group>(null);
  const glowRef = useRef<Group>(null);
  
  useFrame((state) => {
    if (starRef.current) {
      starRef.current.rotation.z = state.clock.elapsedTime * 0.5;
      const scale = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.08; 
      starRef.current.scale.set(scale, scale, scale);
    }
    if (glowRef.current) {
      glowRef.current.rotation.z = -state.clock.elapsedTime * 0.3;
      const glowScale = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.05;
      glowRef.current.scale.set(glowScale, glowScale, glowScale);
    }
  });

  return (
    <group position={at}>
      {/* 底座金环 */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]}>
        <torusGeometry args={[0.2, 0.03, 16, 64]} />
        <meshStandardMaterial color="#FFD700" metalness={0.9} roughness={0.1} emissive="#FFAA00" emissiveIntensity={1} />
      </mesh>
      
      {/* 底盘 */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.06, 32]} />
        <meshStandardMaterial color="#fffbeb" metalness={0.6} roughness={0.2} emissive="#fcd34d" emissiveIntensity={0.5} />
      </mesh>

      {/* 旋转的星芒光环（用点阵代替线条避免穿模横线） */}
      <group ref={glowRef} position={[0, 0, 0.02]}>
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]} position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.015, 8, 8]} />
            <meshStandardMaterial color="#FFF5EE" emissive="#FFD700" emissiveIntensity={2} />
          </mesh>
        ))}
      </group>

      {/* 主体五角星（用压扁的圆锥，不会出现杂乱横线） */}
      <group ref={starRef} position={[0, 0, 0.05]}>
        {Array.from({ length: 5 }).map((_, i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 5]} position={[0, 0.06, 0]}>
            <coneGeometry args={[0.07, 0.2, 4]} />
            <meshStandardMaterial color="#FFD700" metalness={0.9} roughness={0.1} emissive="#FF8800" emissiveIntensity={0.8} />
          </mesh>
        ))}
        
        {/* 中心耀世钻石 */}
        <mesh position={[0, 0, 0.03]}>
          <octahedronGeometry args={[0.05]} />
          <meshStandardMaterial color="#ffffff" metalness={1} roughness={0} emissive="#ffffff" emissiveIntensity={2} />
        </mesh>
      </group>

      {/* 强光照明 */}
      <pointLight position={[0, 0, 0.3]} intensity={1.5} color="#FFD700" distance={1.5} />
    </group>
  );
}

function Room({ badgeCount = 0, isGoalReached = false }: { badgeCount?: number, isGoalReached?: boolean }) {
  // 👇 核心：达成目标 OR 减重>=16，都会点亮大星星
  const showStar = isGoalReached || badgeCount >= 16;
  
  // 如果显示星星，且徽章数>=16，则只显示前15个普通徽章（留个位给星星）
  // 如果徽章数<16（但因为达标显示了星星），则显示全部普通徽章 + 星星
  const normalBadges = (badgeCount >= 16 && showStar) ? 15 : badgeCount;
  
  // 总显示数量
  const totalItems = normalBadges + (showStar ? 1 : 0);
  const itemsPerRow = 4;

  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.075, 0]} receiveShadow><planeGeometry args={[60, 55]} /><meshStandardMaterial color="#e7b39c" roughness={1} /></mesh>
    <Box at={[0, 3.5, -3.5]} size={[45, 7, .11]} color="#f3cabb" />
    <Box at={[0, .085, -3.425]} size={[45, .17, .12]} color="#f9d6c4" />
    {Array.from({ length: 14 }, (_, i) => <Box key={i} at={[(i - 6.5) * .95, -.072, .25]} size={[.009, .002, 7.4]} color="#d9a48e" />)}
    
    <group position={[-2.55, 2.03, -3.36]}>
      <Box at={[0, 0, 0]} size={[1.72, 1.93, .16]} color="#f7e3cd" />
      <Box at={[0, 0, .09]} size={[1.5, 1.7, .04]} color="#dce6cf" />
      <Orb at={[.33, .43, .125]} size={[.26, .26, .02]} color="#fff2bd" />
      <Orb at={[-.29, -.5, .13]} size={[.46, .21, .018]} color="#c1cdad" />
      <Orb at={[.30, -.53, .14]} size={[.45, .19, .018]} color="#aabf9b" />
      <Box at={[0, 0, .14]} size={[.055, 1.79, .05]} color="#f9e6d1" />
      <Box at={[0, .05, .14]} size={[1.59, .055, .05]} color="#f9e6d1" />
      <Box at={[0, -.98, .07]} size={[1.92, .105, .31]} color="#f8dbc4" />
    </group>

    <group position={[1.6, 2.35, -3.37]} rotation={[0, 0, .075]}>
      <Box at={[0, 0, 0]} size={[.66, .8, .11]} color="#bd846f" />
      <Box at={[0, 0, .065]} size={[.56, .70, .025]} color="#fae7d0" />
      <group position={[0, .01, .094]}><Carrot scale={0.8}/></group>
    </group>

    {/* 👇 自动排列的徽章墙 */}
    {totalItems > 0 && (
      <group position={[1.6, 1.7, -3.42]}> 
        {Array.from({ length: totalItems }).map((_, i) => {
          const row = Math.floor(i / itemsPerRow);
          const col = i % itemsPerRow;
          const itemsInThisRow = Math.min(itemsPerRow, totalItems - row * itemsPerRow);
          
          const startX = -(itemsInThisRow - 1) * 0.4 / 2; 
          const x = startX + col * 0.4;
          const y = -row * 0.4; 
          
          // 判断是否是最后一个，并且需要显示星星
          const isLastAndStar = showStar && (i === totalItems - 1);

          return isLastAndStar 
            ? <SuperBadge key="superstar" at={[x, y, 0]} />
            : <Badge key={i} type={i} at={[x, y, 0]} />;
        })}
      </group>
    )}

    <Disc at={[0, -.038, .12]} radius={1.59} depth={.07} scale={[1, 1, .76]} color="#d98e97" />
    <Disc at={[0, .001, .12]} radius={1.49} depth={.014} scale={[1, 1, .76]} color="#efabb1" />
    {Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12; return <Orb key={i} at={[Math.cos(a) * 1.41, .013, .12 + Math.sin(a) * 1.41 * .76]} size={[.025, .007, .017]} color="#fbd1c7" />; })}
    <Plant at={[-1.93, 0, -1.05]} scale={1.03} />
    <group position={[1.49, 0, -.83]} rotation={[0, -.23, 0]}>
      <Orb at={[0, .20, 0]} size={[.39, .22, .30]} color="#b4a0c7" shadow />
      <Orb at={[.09, .38, -.02]} size={[.34, .16, .26]} color="#d3bad5" shadow />
      <Orb at={[.12, .51, -.025]} size={[.038, .035, .031]} color="#ead6e6" />
    </group>
  </group>;
}

function Bunny({ pose, outfit, reduced, userProfile, targetWeight }: { pose: Pose; outfit: Outfit; reduced: boolean; userProfile?: any; targetWeight?: number }) {
  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const ears = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const closed = useRef<Group>(null);
  const paws = useRef<Group>(null);
  const snack = useRef<Group>(null);
  const spark = useRef<Group>(null);
  const mouth = useRef<Mesh>(null);
  const anim = useRef({ tick: -1, age: 0, life: 0 });

  let fatFactor = 1.0;
  let eyeFactor = 1.0;
  let earFactor = 1.0;
  let bellyFactor = 1.0;
  let auraColor = null;

  if (userProfile && userProfile.height && targetWeight) {
    const heightM = userProfile.height / 100;
    const bmi = targetWeight / (heightM * heightM);
    
    if (bmi > 24) {
      fatFactor = 1.0 + Math.min(0.6, (bmi - 24) * 0.05); 
      eyeFactor = 1.0 - Math.min(0.5, (bmi - 24) * 0.05); 
      earFactor = 1.0 - Math.min(0.4, (bmi - 24) * 0.04); 
      bellyFactor = 1.0 + Math.min(0.8, (bmi - 24) * 0.08); 
      auraColor = '#f97316';
    } else if (bmi < 18.5) {
      fatFactor = 1.0 - Math.min(0.5, (18.5 - bmi) * 0.05); 
      eyeFactor = 1.0 + Math.min(0.8, (18.5 - bmi) * 0.1); 
      earFactor = 1.0 + Math.min(0.6, (18.5 - bmi) * 0.08); 
      bellyFactor = 1.0 - Math.min(0.3, (18.5 - bmi) * 0.04); 
      auraColor = '#fbbf24';
    } else {
      auraColor = '#34d399';
    }
  }

  const pushZ = (fatFactor - 1) * 1.5; 
  const heightScale = 1 + (fatFactor - 1) * -0.3;

  useFrame((_, delta) => {
    if (!root.current || !head.current || !ears.current || !eyes.current || !closed.current || !paws.current || !snack.current || !spark.current || !mouth.current) return;
    const a = anim.current;
    const dt = Math.min(delta, .05);
    if (a.tick !== pose.tick) { a.tick = pose.tick; a.age = 0; }
    a.age += dt; a.life += dt;
    const t = a.age, life = a.life, m = pose.motion;

    const sleeping = m === 'sleep';
    const eating = m === 'eat' && t < 2.45;
    const hopping = (m === 'jump' || m === 'celebrate') && t < 1.55;
    const dancing = m === 'dance' && t < 2.3;
    const spinning = m === 'spin' && t < 2.3;
    const tickling = m === 'tickle' && t < 1.55;
    const waving = m === 'wave' && t < 2.5;
    const rolling = m === 'roll' && t < 2.5;
    const celebrating = m === 'celebrate' && t < 1.55;

    let bounce = 0;
    if (hopping && !reduced) bounce = Math.abs(Math.sin(Math.PI * t / 1.55 * (m === 'pet' ? 1 : 2))) * 0.51;
    if (dancing && !reduced) bounce = Math.abs(Math.sin(t * 12)) * 0.2;
    if (tickling && !reduced) bounce = Math.abs(Math.sin(t * 15)) * 0.03;
    if (waving && !reduced) bounce = Math.abs(Math.sin(t * 10)) * 0.05;
    if (rolling && !reduced) bounce = 0.75;
    root.current.position.y = bounce;

    let sway = 0;
    if (sleeping) sway = -0.19;
    else if (m === 'pet' && t < 1.55) sway = Math.sin(t * 11) * 0.12;
    else if (dancing && !reduced) sway = Math.sin(t * 15) * 0.3;
    else if (tickling && !reduced) sway = Math.sin(t * 18) * 0.1;
    else if (waving && !reduced) sway = Math.sin(t * 15) * 0.1;

    if (rolling && !reduced) {
      root.current.rotation.z = -1.4 + Math.sin(t * 6) * 0.2;
      root.current.rotation.x = 0;
      root.current.position.x = Math.sin(t * 4) * 0.2;
    } else {
      root.current.rotation.z = MathUtils.damp(root.current.rotation.z, sway, 12, dt);
      root.current.rotation.x = MathUtils.damp(root.current.rotation.x, 0, 12, dt);
      root.current.position.x = MathUtils.damp(root.current.position.x, 0, 12, dt);
    }

    if (spinning && !reduced) {
      root.current.rotation.y = t * 12;
    } else {
      root.current.rotation.y = MathUtils.damp(root.current.rotation.y, 0.13, 9, dt);
    }

    root.current.scale.y = MathUtils.damp(root.current.scale.y, sleeping ? .73 : 1 + (reduced ? 0 : Math.sin(life * 2.9) * .012), 9, dt);

    let headTilt = 0;
    if (eating) headTilt = .12 + Math.sin(t * 21) * .045;
    if (dancing) headTilt = Math.sin(t * 15) * 0.1;
    if (tickling) headTilt = Math.sin(t * 15) * 0.03;
    head.current.rotation.x = MathUtils.damp(head.current.rotation.x, sleeping ? .12 : headTilt, 10, dt);

    if (dancing) {
      head.current.rotation.y = Math.sin(t * 10) * 0.2;
    } else if (tickling) {
      head.current.rotation.y = Math.sin(t * 18) * 0.08;
    } else {
      head.current.rotation.y = reduced ? 0 : Math.sin(life * 1.15) * .07;
    }

    ears.current.rotation.x = sleeping ? -.23 : hopping && !reduced ? Math.sin(t * 15) * .13 : dancing ? Math.sin(t * 20) * .2 : tickling ? Math.sin(t * 18) * .1 : 0;

    const blink = life % 4.2 > 4.05 && !reduced;
    eyes.current.visible = !sleeping && !blink;
    closed.current.visible = sleeping || blink;

    const leftPaw = paws.current.children[0] as Mesh;
    const rightPaw = paws.current.children[1] as Mesh;

    if (leftPaw) { leftPaw.rotation.z = 0; leftPaw.position.y = 0.70; }
    if (rightPaw) { rightPaw.rotation.z = 0; rightPaw.position.y = 0.70; }
    paws.current.rotation.z = 0;
    paws.current.rotation.x = eating ? -0.13 : 0;
    paws.current.position.y = 0;

    if (rolling && !reduced) {
      paws.current.position.y = 0.9 + Math.sin(t * 20) * 0.15;
      paws.current.rotation.x = 0.6;
      if (leftPaw) leftPaw.rotation.z = Math.sin(t * 25) * 0.4;
      if (rightPaw) rightPaw.rotation.z = Math.sin(t * 25 + Math.PI) * 0.4;
    } else if (waving && !reduced) {
      if (rightPaw) {
        rightPaw.position.y = 0.9;
        rightPaw.rotation.z = Math.sin(t * 15) * 0.6;
      }
    } else if (dancing && !reduced) {
      paws.current.rotation.z = Math.sin(t * 15) * 0.5;
      paws.current.rotation.x = Math.sin(t * 15) * 0.3;
      paws.current.position.y = 0.5;
    } else if (tickling && !reduced) {
      paws.current.rotation.z = Math.sin(t * 15) * 0.1;
      paws.current.position.y = MathUtils.damp(paws.current.position.y, 0.2, 10, dt);
    } else {
      paws.current.position.y = MathUtils.damp(paws.current.position.y, eating ? .2 + Math.sin(t * 21) * .024 : celebrating ? .27 : 0, 10, dt);
    }

    mouth.current.scale.y = eating ? .022 + (Math.sin(t * 21) + 1) * .016 : tickling ? .03 : .015;
    snack.current.visible = eating;
    snack.current.scale.setScalar(eating ? Math.max(.28, 1 - t * .28) : 1);
    spark.current.visible = celebrating;
    spark.current.rotation.z = reduced ? 0 : t * .22;

    const aura = root.current.children[0];
    if (aura && aura.children[0]) {
      aura.rotation.y += dt * 0.5;
    }
  });

  const isLilac = outfit === 'lilac';
  const fur = isLilac ? '#d8b4e2' : '#fff1dc'; 
  const belly = isLilac ? '#f4e6fc' : '#fff9ec'; 
  const cheek = isLilac ? '#c98fd6' : '#f2c4ba'; 
  const innerEar = isLilac ? '#b36dbf' : '#efaebc'; 

  return <group ref={root} position={[0, 0, .2]} rotation={[0, .13, 0]} scale={[fatFactor, heightScale, fatFactor]}>
    
    {auraColor && (
      <group position={[0, 0.05, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.6, 0.05, 16, 64]} />
          <meshStandardMaterial color={auraColor} emissive={auraColor} emissiveIntensity={0.8} transparent opacity={0.6} />
        </mesh>
        {Array.from({length: 6}).map((_, i) => (
          <mesh key={i} position={[Math.cos(i * Math.PI / 3) * 1.4, 0.1, Math.sin(i * Math.PI / 3) * 1.4]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial color={auraColor} emissive={auraColor} emissiveIntensity={1} />
          </mesh>
        ))}
      </group>
    )}

    <Orb at={[.42, .37, -.46]} size={[.29, .27, .25]} color={belly} shadow />
    <Orb at={[0, .64, 0]} size={[.61, .65, .48]} color={fur} shadow />
    
    <Orb at={[0, .55, .33]} size={[.425 * bellyFactor, .44 * bellyFactor, .17 * fatFactor]} color={belly} />
    
    {[-1, 1].map(s => <group key={s}>
      <Orb at={[s * .37, .19, .27]} size={[.28, .176, .405]} color={fur} turn={[0, s * .22, 0]} shadow />
      <Orb at={[s * .40, .22, .578]} size={[.116, .065, .084]} color={cheek} turn={[0, s * .2, 0]} />
    </group>)}
    <group ref={paws}>{[-1, 1].map(s => <Orb key={s} at={[s * .405, .70, .34]} size={[.178, .28, .192]} turn={[.42, 0, -s * .34]} color={fur} shadow />)}</group>

    {outfit === 'bow' && <group position={[0, 1.03, .49]}>
      <Orb at={[-.145, 0, 0]} size={[.167, .105, .068]} color="#cf6d89" turn={[0, 0, -.30]} />
      <Orb at={[.145, 0, 0]} size={[.167, .105, .068]} color="#cf6d89" turn={[0, 0, .30]} />
      <Orb at={[0, 0, .06]} size={[.075, .085, .052]} color="#ec91a6" />
    </group>}

    {outfit === 'scarf' && (
      <group position={[0, 1.05, 0]}>
        <mesh scale={[1, 1, 0.85]}><cylinderGeometry args={[0.52, 0.56, 0.18, 32, 1, true]} /><meshStandardMaterial color="#ef4444" roughness={0.8} side={2} /></mesh>
        <Orb at={[0, -0.05, 0.45]} size={[0.12, 0.12, 0.1]} color="#ef4444" />
        <mesh position={[0.08, -0.25, 0.44]} rotation={[0.1, 0, 0.2]}><boxGeometry args={[0.18, 0.35, 0.06]} /><meshStandardMaterial color="#ef4444" roughness={0.8} /></mesh>
        <mesh position={[-0.1, -0.18, 0.42]} rotation={[0.1, 0, -0.1]}><boxGeometry args={[0.14, 0.25, 0.06]} /><meshStandardMaterial color="#dc2626" roughness={0.8} /></mesh>
      </group>
    )}

    {outfit === 'magic' && <group position={[0, 0.8, -0.45]} rotation={[0.2, 0, 0]}>
      <mesh position={[0, -0.3, 0]} scale={[1.4, 1.2, 0.2]}><sphereGeometry args={[0.6, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#6b21a8" side={2} roughness={0.8} /></mesh>
      <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.4, 0.06, 16, 32]} /><meshStandardMaterial color="#ffd700" metalness={0.8} /></mesh>
    </group>}

    {outfit === 'wings' && (
      <group position={[0, 0.9, -0.4]} scale={[1.2, 1.2, 1.2]}>
        {[-1, 1].map(side => (
          <group key={side} rotation={[0.15, side * 0.45, side * -0.25]}>
            {[0, 1, 2].map(layer => (
              <group key={layer} position={[0, -layer * 0.15, layer * 0.05]}>
                {Array.from({ length: 5 }).map((_, i) => {
                  const angle = side * (0.2 + i * 0.15); 
                  const length = 1.3 - i * 0.1 - layer * 0.1;
                  return (
                    <mesh key={i} position={[side * (i * 0.15), -i * 0.1, 0]} rotation={[0, 0, -angle]} scale={[0.18 - layer * 0.02, length, 0.06]}>
                      <sphereGeometry args={[1, 16, 32]} /><meshStandardMaterial color={layer === 0 ? "#e2e8f0" : layer === 1 ? "#ffffff" : "#fdf2f8"} transparent opacity={0.9 + layer * 0.05} metalness={0.1} roughness={0.2} />
                    </mesh>
                  )
                })}
              </group>
            ))}
          </group>
        ))}
      </group>
    )}

    <group ref={head} position={[0, 1.43, .07]}>
      {outfit === 'glasses' && <group>
        <mesh position={[-0.304, 0.015, 0.54 + pushZ]}><torusGeometry args={[0.14, 0.02, 16, 32]} /><meshStandardMaterial color="#111" metalness={0.9} roughness={0.2} /></mesh>
        <mesh position={[0.304, 0.015, 0.54 + pushZ]}><torusGeometry args={[0.14, 0.02, 16, 32]} /><meshStandardMaterial color="#111" metalness={0.9} roughness={0.2} /></mesh>
        <Box at={[0, 0.015, 0.54 + pushZ]} size={[0.35, 0.02, 0.02]} color="#111" />
        <Box at={[-0.45, 0.015, 0.35 + pushZ]} size={[0.02, 0.02, 0.35]} color="#111" />
        <Box at={[0.45, 0.015, 0.35 + pushZ]} size={[0.02, 0.02, 0.35]} color="#111" />
        <Orb at={[-0.304, 0.015, 0.54 + pushZ]} size={[0.13, 0.13, 0.01]} color="#e0f2fe" shiny />
        <Orb at={[0.304, 0.015, 0.54 + pushZ]} size={[0.13, 0.13, 0.01]} color="#e0f2fe" shiny />
      </group>}

      {outfit === 'headband' && <group position={[0, 0.3, 0]} scale={[1, 1, 0.74]}><mesh><cylinderGeometry args={[0.76, 0.76, 0.16, 32, 1, true]} /><meshStandardMaterial color="#ef4444" roughness={0.5} side={2} /></mesh></group>}
      
      {outfit === 'helmet' && <group position={[0, 0, 0]}>
        <mesh><sphereGeometry args={[0.85, 32, 32, 0, Math.PI * 2, 0, Math.PI / 1.8]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={0.4} metalness={0.5} roughness={0.1} /></mesh>
        <mesh position={[0, 0.1, 0.6]} rotation={[0.3, 0, 0]}><sphereGeometry args={[0.4, 32, 32, 0, Math.PI * 2, 0, Math.PI / 4]} /><meshStandardMaterial color="#38bdf8" transparent opacity={0.3} metalness={0.9} /></mesh>
      </group>}

      {outfit === 'crown' && <group position={[0, 0.55, 0]} scale={[1.3, 1.3, 1.3]}>
        <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.2, 32]} /><meshStandardMaterial color="#FFD700" metalness={0.8} roughness={0.2} emissive="#FFB300" emissiveIntensity={0.2} /></mesh>
        {Array.from({ length: 8 }).map((_, i) => { const angle = (i * Math.PI * 2) / 8; return <mesh key={`dot-${i}`} position={[Math.cos(angle) * 0.33, 0, Math.sin(angle) * 0.33]}><sphereGeometry args={[0.05, 16, 16]} /><meshStandardMaterial color="#FFD700" metalness={0.8} roughness={0.2} emissive="#FFB300" emissiveIntensity={0.2} /></mesh> })}
        {Array.from({ length: 5 }).map((_, i) => { const angle = (i * Math.PI * 2) / 5; return <group key={`spike-${i}`} position={[Math.cos(angle) * 0.28, 0.1, Math.sin(angle) * 0.28]} rotation={[0, -angle + Math.PI / 2, 0]}><mesh position={[0, 0.15, 0]} rotation={[0.3, 0, 0]}><coneGeometry args={[0.1, 0.35, 16]} /><meshStandardMaterial color="#FFD700" metalness={0.8} roughness={0.2} emissive="#FFB300" emissiveIntensity={0.2} /></mesh><mesh position={[0, 0.32, -0.05]}><sphereGeometry args={[0.06, 16, 16]} /><meshStandardMaterial color="#FFD700" metalness={0.8} roughness={0.2} emissive="#FFB300" emissiveIntensity={0.2} /></mesh><mesh position={[0, 0.08, 0.06]}><sphereGeometry args={[0.04, 16, 16]} /><meshStandardMaterial color="#ef4444" metalness={0.8} roughness={0.1} /></mesh></group> })}
      </group>}

      <group ref={ears} scale={[1, earFactor, 1]}>
        {[-1, 1].map(s => <group key={s} position={[s * .37, .59, -.05]} rotation={[s === 1 ? .05 : -.105, 0, -s * .23]}>
          <Orb at={[0, .37, 0]} size={[.214, s === 1 ? .65 : .58, .188]} color={fur} shadow />
          <Orb at={[0, .43, .108]} size={[.123, s === 1 ? .473 : .414, .093]} color={innerEar} />
        </group>)}
      </group>

      <Orb at={[0, 0, 0]} size={[.758, .615, .556]} color={fur} shadow />

      {[-1, 1].map(s => <group key={s}>
        <Orb at={[s * .49, -.146, .383 + pushZ]} size={[.147, .073, .043]} color={cheek} turn={[0, s * .64, -s * .09]} />
        <Orb at={[s * .114, -.129, .474 + pushZ]} size={[.167, .117, .104]} color={belly} />
      </group>)}

      <group ref={eyes} scale={[eyeFactor, eyeFactor, eyeFactor]}>
        {[-1, 1].map(s => <group key={s} position={[s * .304, .015, .56 + pushZ]} rotation={[0, s * .34, 0]}>
          <Orb at={[0, 0, 0]} size={[.084, .111, .046]} color="#392c32" shiny />
          <Orb at={[-.022, .035, .041]} size={[.023, .025, .012]} color="#fffdf6" />
          <Orb at={[.028, -.035, .037]} size={[.011, .012, .008]} color="#dbafb2" />
        </group>)}
      </group>

      <group ref={closed} visible={false}>{[-1, 1].map(s => <Orb key={s} at={[s * .306, .009, .56 + pushZ]} size={[.083, .019, .019]} color="#6a4950" turn={[0, s * .32, s * .10]} />)}</group>
      <Orb at={[0, -.083, .60 + pushZ]} size={[.066, .043, .042]} color="#d48296" shiny />
      <mesh ref={mouth} geometry={sphere} position={[0, -.175, .60 + pushZ]} scale={[.046, .015, .017]}><meshStandardMaterial color="#9c6670" /></mesh>
    </group>

    <group ref={snack} position={[0, .99, .72]} visible={false}><Carrot /></group>
    <group ref={spark} position={[0, 1.58, .09]} visible={false}>
      {[[-.99, .13, .02], [.95, .44, -.06], [-.78, .76, .02], [1.08, -.26, .07]].map(([x, y, z], i) => <mesh key={i} position={[x, y, z]} scale={i === 1 ? .13 : .085} rotation={[.3, .2, .2]}><octahedronGeometry /><meshStandardMaterial color={i % 2 ? '#ffc66f' : '#e98caa'} emissive={i % 2 ? '#e6a74e' : '#d26488'} emissiveIntensity={.45} /></mesh>)}
    </group>
  </group>;
}
function frameCamera(camera: OrthographicCamera, width: number, height: number) {
  camera.position.set(1.45, 3.24, 10);
  camera.lookAt(new Vector3(0, 1.52, 0));
  camera.zoom = Math.min(width / 4.0, height / 3.99);
  camera.updateProjectionMatrix();
}
function Camera() {
  const { camera, size } = useThree();
  useEffect(() => {
    if (camera instanceof OrthographicCamera) frameCamera(camera, size.width, size.height);
  }, [camera, size.width, size.height]);
  return null;
}

// 👇 接收 isGoalReached，并传给 Room
export default function BunnyScene({ pose, outfit, active, reduced, onContextLost, userProfile, targetWeight, badgeCount, isGoalReached }: { pose: Pose; outfit: Outfit; active: boolean; reduced: boolean; onContextLost: () => void; userProfile?: any; targetWeight?: number; badgeCount?: number; isGoalReached?: boolean }) {
  return <Canvas className="scene-wrap" aria-hidden="true" orthographic shadows dpr={[1, 1.5]} frameloop={active ? 'always' : 'never'}
    gl={{ antialias: true, powerPreference: 'low-power', alpha: false }} camera={{ near: .1, far: 42, position: [1.45, 3.24, 10] }}
    onCreated={({ gl }) => { gl.domElement.addEventListener('webglcontextlost', onContextLost, { once: true }); }}>
    <color attach="background" args={['#f3cabb']} />
    <hemisphereLight args={['#fff5df', '#c59293', 2.05]} />
    <directionalLight castShadow position={[-3.8, 6, 4.5]} intensity={2.25} color="#fff0de" shadow-mapSize={[512, 512]} shadow-camera-left={-4.6} shadow-camera-right={4.6} shadow-camera-top={4.5} shadow-camera-bottom={-4.5} shadow-normalBias={.028} shadow-radius={3} />
    <directionalLight position={[2, 3, -2]} intensity={.8} color="#ffe5ec" />
    <Room badgeCount={badgeCount} isGoalReached={isGoalReached} />
    <Bunny pose={pose} outfit={outfit} reduced={reduced} userProfile={userProfile} targetWeight={targetWeight} />
    <Camera />
  </Canvas>;
}