import {SphereGeometry} from 'three';

export const sphere = new SphereGeometry(1, 24, 16);
export type XYZ = [number, number, number];
export const headSize: XYZ = [.758, .615, .556];

export function Orb({ at, size, color, turn = [0, 0, 0], shiny = false, shadow = false }: { at: XYZ; size: XYZ; color: string; turn?: XYZ; shiny?: boolean; shadow?: boolean }) {
  return <mesh geometry={sphere} position={at} scale={size} rotation={turn} castShadow={shadow}><meshStandardMaterial color={color} roughness={shiny ? .25 : .88} /></mesh>;
}
