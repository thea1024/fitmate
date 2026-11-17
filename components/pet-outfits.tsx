import {BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, TubeGeometry, Vector3} from 'three';
import type {Outfit} from '@/lib/types';
import {Orb, headSize, type XYZ} from './pet-orb';

const TAU = 2 * Math.PI;
const [headX, headY, headZ] = headSize;
const gold = '#eab44f';
const cranberry = '#b93f54';

function curveTube(points: XYZ[], radius: number) {
  const curve = new CatmullRomCurve3(points.map(point => new Vector3(...point)));
  return new TubeGeometry(curve,32,radius,8,false);
}

function trimLoop(profile: XYZ[], depthOffset = 0) {
  const segments = 80;
  const rings = profile.length;
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = i * TAU / segments;
    for (const [radiusX, height, radiusZ] of profile) {
      vertices.push(radiusX * Math.sin(angle), height, depthOffset + radiusZ * Math.cos(angle));
    }
    for (let j = 0; j < rings; j++) {
      const first = i * rings + j;
      const next = ((i + 1) % segments) * rings + j;
      const nextRing = (j + 1) % rings;
      indices.push(first,next,next - j + nextRing,first,next - j + nextRing,first - j + nextRing);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function headSlice(y: number, allowance: number): XYZ {
  const scale = Math.sqrt(1 - (y / headY) ** 2);
  return [headX * scale + allowance, y, headZ * scale + allowance];
}

const headband = trimLoop([
  headSlice(.255,.006), headSlice(.259,.024), headSlice(.276,.032),
  headSlice(.36,.032), headSlice(.377,.024), headSlice(.381,.006),
]);
const bandStitches = [.272,.364].map(y => {
  const [x,,z] = headSlice(y,.03);
  return trimLoop([[x-.005,y-.004,z-.005],[x,y-.003,z],[x,y+.003,z],[x-.005,y+.004,z-.005]]);
});

const crownDepth = .214;
const crownWidth = .247;
const crownRadius = .175;
const headSurface = (x: number, z: number) => headY * Math.sqrt(Math.max(0,1 - (x/headX)**2 - (z/headZ)**2));
const crownPeak = (angle: number) => .159 * ((1 + Math.cos(angle * 5)) / 2) ** 2;

function makeCrown() {
  // Keep the lower rim on the forehead contour; the ring is open between the ears.
  const section = [
    [.96,.002,0],[1,.010,0],[1.03,.027,0],[1.015,.040,0],[1.02,.077,.72],
    [1.03,.096,1],[1.008,.108,1],[.956,.108,1],[.936,.094,1],[.94,.078,.72],
    [.925,.023,0],[.928,.006,0],
  ];
  const segments = 100;
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = i * TAU / segments;
    const width = crownWidth * Math.sin(angle);
    const depth = crownRadius * Math.cos(angle);
    const base = headSurface(width,crownDepth + depth);
    for (const [radius,height,peak] of section) {
      vertices.push(width * radius, base + height + crownPeak(angle) * peak, crownDepth + depth * radius);
    }
    for (let j = 0; j < section.length; j++) {
      const a = i * section.length + j;
      const b = ((i + 1) % segments) * section.length + j;
      const offset = (j + 1) % section.length - j;
      indices.push(a,b,b+offset,a,b+offset,a+offset);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
const crown = makeCrown();
const crownBeads: XYZ[] = Array.from({length:5},(_,i) => {
  const angle = i * TAU / 5;
  const x = crownWidth * Math.sin(angle);
  const z = crownDepth + crownRadius * Math.cos(angle);
  return [x, headSurface(x,z) + .108 + crownPeak(angle), z];
});
const jewelY = headSurface(0,crownDepth+crownRadius) + .098;

function Crown() {
  return <group name="gold-crown">
    <mesh geometry={crown} castShadow>
      <meshStandardMaterial color={gold} metalness={.38} roughness={.29} emissive="#a65b17" emissiveIntensity={.09}/>
    </mesh>
    {crownBeads.map((at,i)=><Orb key={i} at={at} size={[.027,.026,.027]} color="#ffd684" shiny/>)}
    <Orb at={[0,jewelY,.402]} size={[.054,.062,.023]} color="#ffe091" shiny/>
    <mesh position={[0,jewelY,.427]} scale={[.037,.049,.018]} rotation={[0,0,Math.PI / 4]}>
      <octahedronGeometry/><meshStandardMaterial color="#b73558" roughness={.24} metalness={.15}/>
    </mesh>
  </group>;
}

const bridge = curveTube([[-.137,.011,.618],[-.071,.048,.624],[0,.061,.629],[.071,.048,.624],[.137,.011,.618]],.017);
const temple = curveTube([[.48,.034,.591],[.601,.036,.494],[.703,.027,.297],[.745,-.004,.123]],.018);

function Glasses() {
  const frame = '#5d3c45';
  return <group name="rounded-glasses">
    <mesh geometry={bridge}><meshStandardMaterial color={frame} roughness={.42}/></mesh>
    {[-1,1].map(side => <group key={side} scale={[side,1,1]}>
      <mesh geometry={temple}><meshStandardMaterial color={frame} roughness={.42}/></mesh>
      <group position={[.307,.016,.612]} rotation={[0,.135,0]} scale={[1,.94,1]}>
        <mesh><torusGeometry args={[.172,.018,12,44]}/><meshStandardMaterial color={frame} roughness={.42}/></mesh>
        <mesh><circleGeometry args={[.161,40]}/><meshStandardMaterial color="#e4f0ff" transparent opacity={.1} depthWrite={false} side={DoubleSide}/></mesh>
        <Orb at={[-.083,.084,.005]} size={[.032,.01,.004]} turn={[0,0,.55]} color="#fff7ef"/>
        <Orb at={[.177,.015,-.004]} size={[.021,.022,.023]} color="#e6b67b" shiny/>
      </group>
    </group>)}
  </group>;
}

const helmetCollar = trimLoop([
  [.583,-.483,.446],[.636,-.478,.509],[.661,-.442,.532],[.659,-.398,.533],
  [.634,-.372,.508],[.572,-.376,.449],
], .052);
const helmetSeal = trimLoop([
  [.636,-.449,.511],[.668,-.445,.538],[.669,-.429,.539],[.636,-.427,.511],
], .052);
const visorEdge = (theta: number) => {
  const y = .03 + .61 * Math.cos(theta);
  const points: XYZ[] = Array.from({length:25},(_,i) => {
    const angle = Math.PI * i / 24;
    return [.827 * Math.sin(theta) * Math.cos(angle), y, .061 + .675 * Math.sin(theta) * Math.sin(angle)];
  });
  return curveTube(points,.015);
};
const visorRims = [.98,2.32].map(visorEdge);

function Helmet() {
  return <group name="ear-clear-helmet">
    <mesh geometry={helmetCollar} castShadow><meshStandardMaterial color="#e5e8f7" roughness={.5}/></mesh>
    <mesh geometry={helmetSeal}><meshStandardMaterial color="#a59cc8" roughness={.48}/></mesh>
    {visorRims.map((geometry,i)=><mesh key={i} geometry={geometry}><meshStandardMaterial color="#c5c5e0" roughness={.35}/></mesh>)}
    {[-1,1].map(side => <group key={side} position={[side*.743,-.065,.06]}>
      <Orb at={[0,0,0]} size={[.14,.32,.196]} color="#edeaf8" shadow/>
      <Orb at={[side*.098,-.018,.016]} size={[.066,.166,.126]} color="#a99dc7" shiny/>
      <Orb at={[side*.142,-.031,.041]} size={[.024,.063,.05]} color="#f8c998"/>
    </group>)}
    <mesh position={[0,.03,.061]} scale={[.827,.61,.675]} renderOrder={2}>
      <sphereGeometry args={[1,48,32,0,Math.PI,.98,1.34]}/>
      <meshStandardMaterial color="#d8eaff" transparent opacity={.19} depthWrite={false} roughness={.19}/>
    </mesh>
  </group>;
}

export function HeadOutfit({outfit}:{outfit:Outfit}) {
  if (outfit === 'crown') return <Crown/>;
  if (outfit === 'glasses') return <Glasses/>;
  if (outfit === 'helmet') return <Helmet/>;
  if (outfit === 'headband') return <group name="fitted-headband">
    <mesh geometry={headband}><meshStandardMaterial color={cranberry} roughness={.86}/></mesh>
    {bandStitches.map((geometry,i)=><mesh key={i} geometry={geometry}><meshStandardMaterial color="#f9cbd0" roughness={.9}/></mesh>)}
    <Orb at={[.207,.318,.521]} size={[.056,.025,.009]} turn={[0,.25,-.1]} color="#fbddd7"/>
  </group>;
  return null;
}

const neckBand = trimLoop([
  [.494,.943,.428],[.547,.958,.491],[.557,1.009,.52],[.541,1.075,.505],
  [.508,1.112,.472],[.467,1.098,.424],
], .03);
const scarfStitch = curveTube([[-.035,.89,.61],[.014,.827,.601],[.046,.757,.56]],.007);

function Bow() {
  return <group name="soft-bow" position={[0,.99,.57]}>
    {[-1,1].map(side=><group key={side} position={[side*.116,0,0]} rotation={[0,side*.05,side*.26]}>
      <Orb at={[0,0,0]} size={[.139,.086,.037]} color="#c76183" shadow/>
      <Orb at={[side*.031,.022,.024]} size={[.089,.047,.017]} color="#df839f"/>
    </group>)}
    <Orb at={[0,0,.035]} size={[.062,.071,.035]} color="#efa0b3" shiny/>
    <Orb at={[.012,.019,.062]} size={[.026,.014,.006]} color="#f7bec7"/>
  </group>;
}

function Scarf() {
  return <group name="wrapped-scarf">
    <mesh geometry={neckBand} castShadow><meshStandardMaterial color={cranberry} roughness={.91}/></mesh>
    <Orb at={[.064,1.001,.556]} size={[.109,.086,.059]} color="#d66a77" shadow/>
    <Orb at={[.038,.815,.567]} size={[.078,.198,.034]} turn={[-.155,0,.14]} color={cranberry} shadow/>
    <Orb at={[.146,.893,.565]} size={[.076,.136,.032]} turn={[-.1,.08,.31]} color="#d36070" shadow/>
    <mesh geometry={scarfStitch}><meshStandardMaterial color="#e48d94" roughness={.92}/></mesh>
  </group>;
}

function capePoint(u: number, t: number): XYZ {
  const width = .435 + .36 * t;
  return [u * width, 1.155 - .98 * t + .14 * u * u * t,
    -.439 - .366 * t + .156 * u * u + .033 * Math.cos(u * 3 * Math.PI) * t];
}

function makeCape() {
  const rows = 20;
  const columns = 32;
  const points: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= columns; j++) {
      points.push(...capePoint(2 * j / columns - 1, i / rows));
      if (i < rows && j < columns) {
        const a = i * (columns+1) + j;
        const b = a + columns + 1;
        indices.push(a,a+1,b,a+1,b+1,b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(points,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
const cape = makeCape();
const capeEdges = [
  curveTube(Array.from({length:21},(_,i) => capePoint(i/10 - 1,1)),.015),
  ...[-1,1].map(side => curveTube(Array.from({length:13},(_,i) => capePoint(side,i/12)),.013)),
];

function Cape() {
  return <group name="folded-cape">
    <mesh geometry={cape} castShadow><meshStandardMaterial color="#735296" side={DoubleSide} roughness={.86}/></mesh>
    {capeEdges.map((geometry,i)=><mesh key={i} geometry={geometry}><meshStandardMaterial color="#cfa466" roughness={.53}/></mesh>)}
    <mesh geometry={neckBand}><meshStandardMaterial color="#81619f" roughness={.84}/></mesh>
    <Orb at={[0,1.027,.584]} size={[.077,.083,.029]} color="#f3c377" shiny/>
    <mesh position={[0,1.027,.619]} scale={[.043,.049,.016]} rotation={[0,0,Math.PI / 4]}>
      <octahedronGeometry/><meshStandardMaterial color="#b78bdb" roughness={.34}/>
    </mesh>
  </group>;
}

const feathers = [
  [.595,.583,.358,-.94],[.635,.423,.344,-1.18],[.624,.265,.32,-1.42],
  [.555,.128,.286,-1.62],[.463,.008,.246,-1.78],
] as const;

function Wings() {
  return <group name="layered-wings">
    {[-1,1].map(side => <group key={side} position={[side*.254,.925,-.495]} scale={[side,1,1]}>
      <Orb at={[.133,.078,.025]} size={[.224,.22,.105]} color="#e2cbd9" shadow/>
      {feathers.map(([x,y,length,angle],i)=>
        <Orb key={i} at={[x,y,-.075+i*.007]} size={[.113,length,.069]} turn={[.05,0,angle]} color={i%2 ? '#f6e7ef' : '#fff2f3'} shadow/>
      )}
      <Orb at={[.358,.29,.012]} size={[.214,.319,.093]} turn={[0,0,-.94]} color="#fff7f5" shadow/>
      <Orb at={[.403,.135,.019]} size={[.133,.245,.076]} turn={[0,0,-1.26]} color="#f7e7ec"/>
      <Orb at={[.146,.10,.1]} size={[.073,.075,.023]} color="#efd5b3"/>
    </group>)}
  </group>;
}

export function BodyOutfit({outfit}:{outfit:Outfit}) {
  if (outfit === 'bow') return <Bow/>;
  if (outfit === 'scarf') return <Scarf/>;
  if (outfit === 'magic') return <Cape/>;
  if (outfit === 'wings') return <Wings/>;
  return null;
}
