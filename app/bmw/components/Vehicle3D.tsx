"use client";

import { ContactShadows, Line, OrbitControls, RoundedBox } from "@react-three/drei";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { MeshTarget } from "@/lib/bmw/types";

export type VisibilityState = { body: boolean; transparentBody: boolean; wheels: boolean; engine: boolean; drivetrain: boolean; suspension: boolean; brakes: boolean; exhaust: boolean; electrical: boolean; interior: boolean; doors: boolean; roof: boolean };
export type CameraPreset = "perspective" | "front" | "rear" | "left" | "right" | "top" | "underside";

export const vehicleRegions = [
  "engine-bay", "front-left", "front-right", "rear-left", "rear-right", "front-suspension", "rear-suspension",
  "front-strut-left", "front-strut-right", "front-steering-knuckle-left", "front-steering-knuckle-right", "front-control-arms-left", "front-control-arms-right", "front-stabilizer-left", "front-stabilizer-right", "front-stabilizer", "front-subframe",
  "rear-shocks", "rear-springs", "rear-control-arms", "rear-wheel-carrier-left", "rear-wheel-carrier-right", "rear-stabilizer", "rear-subframe",
  "cooling-system", "radiator", "cooling-fan", "thermostat-housing", "water-pump", "expansion-tank", "coolant-hoses", "intake-system", "turbocharger", "turbo-actuator", "turbo-mount", "turbo-heat-shield", "charge-air-system", "egr-system", "egr-cooler", "egr-cooler-pipe", "egr-valve", "vacuum-components", "egr-vacuum-control", "exhaust-manifold", "turbo-outlet", "dpf-system", "dpf-filter", "dpf-pressure-sensor", "dpf-pressure-lines", "exhaust-temperature-sensor", "dpf-temperature-sensor-110", "dpf-sensor-heat-shield", "dpf-mounting", "oxygen-sensor", "dpf-clamps", "fuel-system", "engine-sensors",
  "front-brakes", "rear-brakes", "front-brake-disc", "rear-brake-disc", "front-brake-pads", "rear-brake-pads", "front-brake-caliper-left", "front-brake-caliper-right", "rear-brake-caliper-left", "rear-brake-caliper-right", "front-brake-carrier", "rear-brake-carrier", "front-brake-hose", "rear-brake-hose", "front-brake-wear-sensor", "rear-brake-wear-sensor", "parking-brake", "parking-brake-cables", "front-hub-left", "front-hub-right", "rear-hub-left", "rear-hub-right", "front-wheel-bearing-left", "front-wheel-bearing-right", "rear-wheel-bearing-left", "rear-wheel-bearing-right", "wheels", "exhaust", "underbody", "transmission", "manual-gearbox", "gearbox-output-flange", "gearbox-flex-disc", "gearbox-output-centering", "differential", "differential-housing", "differential-input-coupling", "differential-input-flange", "differential-output-left", "differential-output-right", "differential-rear-mounts", "driveshaft", "propeller-shaft", "propeller-shaft-front", "propeller-shaft-rear", "propeller-shaft-joints", "center-support-bearing", "center-support-bracket", "rear-axle-shaft-left", "rear-axle-shaft-right", "fuel-tank",
  "front-axle", "rear-axle", "steering-rack", "steering-rack-housing", "steering-rack-mounts", "steering-rack-bellows", "tie-rod-left", "tie-rod-right", "outer-tie-rod-left", "outer-tie-rod-right", "steering-column", "steering-lower-shaft", "steering-column-joints", "power-steering-pump", "power-steering-reservoir", "power-steering-pressure-hose", "power-steering-return-line", "power-steering-cooler", "clutch",
  "front-bumper", "rear-bumper", "left-side-body", "right-side-body", "tailgate", "interior", "dashboard", "engine-electrical", "exterior-electrical",
  "headlights", "headlight-washers", "rear-lights", "panorama-roof", "roof-rails", "pdc", "mirrors", "hvac", "ac-compressor", "blower-motor", "audio", "battery", "alternator", "starter", "dde", "frm-jbe-cas", "xenon-modules", "pdc-module",
  "rear-power-distribution", "cas-module", "jbe-module", "footwell-module", "professional-radio", "hifi-amplifier", "cd-changer", "hvac-condenser", "hvac-lines", "hvac-pressure-sensor", "hvac-evaporator", "hvac-heater-core", "hvac-control", "front-level-sensor", "rear-level-sensor", "mirror-left-electrical", "mirror-right-electrical", "heated-seat-left", "heated-seat-right", "panorama-roof-motor", "panorama-roof-switch", "hvac-flap-motors", "hvac-auc-sensor", "hvac-solar-sensor", "hvac-condensation-sensor", "hvac-microfilter-housing",
] as const;

type Props = {
  selectedRegion: string | null;
  onSelectRegion: (region: string) => void;
  visibility: VisibilityState;
  explode: number;
  preset: CameraPreset;
  focusTarget?: MeshTarget | null;
  maintenanceMode?: boolean;
  lightingMode?: "daylight" | "studio";
};

function Selectable({ region, selected, children, onSelect }: { region: string; selected: boolean; children: React.ReactNode; onSelect: (region: string) => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <group
      onClick={(event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onSelect(region); }}
      onPointerOver={(event) => { event.stopPropagation(); setHovered(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = "default"; }}
      scale={selected ? 1.035 : hovered ? 1.018 : 1}
    >
      {children}
      {(selected || hovered) && <pointLight color={selected ? "#ff7a3d" : "#75a9ff"} intensity={selected ? 3 : 1.4} distance={3.2} />}
    </group>
  );
}

function Style160Spoke({ angle, face }: { angle: number; face: number }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0.075, -0.027);
    shape.quadraticCurveTo(0.17, -0.025, 0.305, -0.014);
    shape.quadraticCurveTo(0.33, 0, 0.305, 0.014);
    shape.quadraticCurveTo(0.17, 0.025, 0.075, 0.027);
    shape.closePath();
    const result = new THREE.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.007, bevelSegments: 2, curveSegments: 8 });
    result.translate(0, 0, -0.016);
    result.computeVertexNormals();
    return result;
  }, []);
  return <mesh geometry={geometry} position={[0, 0, face]} rotation={[0, 0, angle]} castShadow>
    <meshPhysicalMaterial color="#c9cdd1" metalness={0.88} roughness={0.2} clearcoat={0.38} />
  </mesh>;
}

function Wheel({ x, z, region, axle, selected, onSelect, showWheel, showBrakes }: { x: number; z: number; region: string; axle: "front" | "rear"; selected: string | null; onSelect: (id: string) => void; showWheel: boolean; showBrakes: boolean }) {
  const side = z > 0 ? "left" : "right";
  const brakeRegion = `${axle}-brakes`;
  const caliperRegion = `${axle}-brake-caliper-${side}`;
  const hubRegion = `${axle}-hub-${side}`;
  const bearingRegion = `${axle}-wheel-bearing-${side}`;
  const face = z > 0 ? 0.178 : -0.178;
  return (
    <group position={[x, 0.08, z]}>
      {showWheel && <Selectable region={region} selected={selected === region || selected === "wheels"} onSelect={onSelect}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.465, 0.465, 0.31, 64]} /><meshPhysicalMaterial color="#08090b" roughness={0.94} clearcoat={0.05} /></mesh>
        <mesh position={[0, 0, face]} rotation={[0, 0, 0]}><torusGeometry args={[0.424, 0.033, 12, 64]} /><meshStandardMaterial color="#101216" roughness={0.9} /></mesh>
        <mesh position={[0, 0, face * .95]}><torusGeometry args={[0.349, 0.028, 10, 64]} /><meshPhysicalMaterial color="#aeb4ba" metalness={0.9} roughness={0.19} clearcoat={0.35} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.334, 0.334, 0.306, 56]} /><meshPhysicalMaterial color="#8d949a" metalness={0.88} roughness={0.25} clearcoat={0.26} /></mesh>
        <mesh position={[0, 0, face * .93]}><torusGeometry args={[0.292, 0.018, 8, 64]} /><meshStandardMaterial color="#d7dadd" metalness={0.92} roughness={0.16} /></mesh>
        {Array.from({ length: 16 }, (_, index) => <Style160Spoke key={index} angle={index * Math.PI / 8} face={face} />)}
        <mesh position={[0,0,face + (z > 0 ? .018 : -.018)]} rotation={[Math.PI / 2,0,0]}><cylinderGeometry args={[.076,.076,.028,32]} /><meshPhysicalMaterial color="#d3d6d8" metalness={.88} roughness={.18} clearcoat={.45} /></mesh>
        <mesh position={[0,0,face + (z > 0 ? .036 : -.036)]} rotation={[Math.PI / 2,0,0]}><cylinderGeometry args={[.046,.046,.009,28]} /><meshStandardMaterial color="#315c94" metalness={.78} roughness={.2} /></mesh>
        {Array.from({ length: 5 }, (_, index) => { const angle = index * Math.PI * .4; return <mesh key={`lug-${index}`} position={[Math.cos(angle)*.104,Math.sin(angle)*.104,face + (z > 0 ? .035 : -.035)]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.015,.015,.018,12]}/><meshStandardMaterial color="#30353b" metalness={.85} roughness={.24}/></mesh>; })}
      </Selectable>}
      {showBrakes && <>
        <Selectable region={`${axle}-brake-disc`} selected={selected === `${axle}-brake-disc` || selected === brakeRegion} onSelect={onSelect}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[axle === "front" ? 0.3 : 0.28, axle === "front" ? 0.3 : 0.28, 0.11, 28]} /><meshStandardMaterial color="#8c97a4" metalness={0.72} roughness={0.28} /></mesh>
        </Selectable>
        <Selectable region={caliperRegion} selected={selected === caliperRegion || selected === brakeRegion} onSelect={onSelect}>
          <mesh position={[0.05, 0, z > 0 ? 0.19 : -0.19]} castShadow><boxGeometry args={[0.24, 0.42, 0.13]} /><meshStandardMaterial color="#e66732" roughness={0.4} /></mesh>
        </Selectable>
        <Selectable region={`${axle}-brake-carrier`} selected={selected === `${axle}-brake-carrier`} onSelect={onSelect}>
          <mesh position={[-0.02, 0, z > 0 ? 0.14 : -0.14]}><torusGeometry args={[0.23, 0.025, 8, 18, Math.PI * 1.2]} /><meshStandardMaterial color="#5f6975" metalness={0.68} /></mesh>
        </Selectable>
        <Selectable region={`${axle}-brake-pads`} selected={selected === `${axle}-brake-pads`} onSelect={onSelect}>
          <mesh position={[0.05, 0, z > 0 ? 0.125 : -0.125]}><boxGeometry args={[0.18, 0.3, 0.025]} /><meshStandardMaterial color="#caa36d" roughness={0.6} /></mesh>
        </Selectable>
        <Selectable region={`${axle}-brake-hose`} selected={selected === `${axle}-brake-hose`} onSelect={onSelect}>
          <mesh position={[0.02, 0.32, z > 0 ? 0.16 : -0.16]} rotation={[0, 0, 0.55]}><cylinderGeometry args={[0.018, 0.018, 0.45, 8]} /><meshStandardMaterial color="#4f6d7d" /></mesh>
        </Selectable>
        <Selectable region={`${axle}-brake-wear-sensor`} selected={selected === `${axle}-brake-wear-sensor`} onSelect={onSelect}>
          <mesh position={[0.15, -0.2, z > 0 ? 0.21 : -0.21]}><sphereGeometry args={[0.035, 10, 8]} /><meshStandardMaterial color="#5bc3d4" emissive="#174c56" /></mesh>
        </Selectable>
        {axle === "rear" && <Selectable region="parking-brake" selected={selected === "parking-brake"} onSelect={onSelect}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.18, 0.025, 8, 22]} /><meshStandardMaterial color="#d3a55f" metalness={0.5} /></mesh>
        </Selectable>}
      </>}
      <Selectable region={hubRegion} selected={selected === hubRegion} onSelect={onSelect}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13, 0.13, 0.2, 18]} /><meshStandardMaterial color="#8392a2" metalness={0.76} /></mesh>
      </Selectable>
      <Selectable region={bearingRegion} selected={selected === bearingRegion} onSelect={onSelect}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.115, 0.018, 8, 20]} /><meshStandardMaterial color="#d0d7de" metalness={0.85} /></mesh>
      </Selectable>
    </group>
  );
}

function TechnicalSpring({ position, color = "#d7854e", scale = 1 }: { position: [number, number, number]; color?: string; scale?: number }) {
  return <group position={position} scale={scale}>{[-0.3, -0.18, -0.06, 0.06, 0.18, 0.3].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.16, 0.025, 8, 20]} /><meshStandardMaterial color={color} metalness={0.55} roughness={0.4} /></mesh>)}</group>;
}

type LoftSection = { x: number; ring: Array<[number, number]> };
type ShapeCommand = ["M" | "L", number, number] | ["Q", number, number, number, number];

// BMW's 2005 Touring dimensions are represented at 1.431 scene units per metre:
// 4,520 x 1,817 x 1,418 mm, 2,760 mm wheelbase. Existing axle centres remain authoritative.
const bodyRing = (bottom: number, sill: number, mid: number, shoulder: number, crown: number, sillWidth: number, midWidth: number, shoulderWidth: number, crownWidth: number): Array<[number, number]> => [
  [bottom,-sillWidth*.56],[sill,-sillWidth],[mid,-midWidth],[shoulder,-shoulderWidth],[crown,-crownWidth],[crown+.035,0],
  [crown,crownWidth],[shoulder,shoulderWidth],[mid,midWidth],[sill,sillWidth],[bottom,sillWidth*.56],[bottom-.025,0],
];
const cabinRing = (lower: number, middle: number, roof: number, lowerWidth: number, middleWidth: number, roofWidth: number): Array<[number, number]> => [
  [lower,-lowerWidth],[middle,-middleWidth],[roof-.035,-roofWidth],[roof,0],[roof-.035,roofWidth],[middle,middleWidth],[lower,lowerWidth],[lower-.025,0],
];

const E91_LOWER_SHELL: LoftSection[] = [
  {x:3.26,ring:bodyRing(.18,.23,.49,.8,.9,.68,.89,.77,.34)},
  {x:3.12,ring:bodyRing(.12,.2,.57,.94,1.04,.91,1.09,1.0,.48)},
  {x:2.84,ring:bodyRing(.08,.19,.63,1.02,1.13,1.08,1.24,1.15,.63)},
  {x:2.4,ring:bodyRing(.06,.18,.65,1.05,1.18,1.15,1.29,1.21,.74)},
  {x:2.0,ring:bodyRing(.06,.17,.66,1.06,1.19,1.17,1.3,1.22,.78)},
  {x:1.42,ring:bodyRing(.06,.17,.66,1.07,1.13,1.17,1.3,1.23,.81)},
  {x:.48,ring:bodyRing(.06,.17,.66,1.08,1.1,1.17,1.3,1.24,.83)},
  {x:-.62,ring:bodyRing(.06,.17,.67,1.09,1.11,1.17,1.3,1.25,.84)},
  {x:-1.42,ring:bodyRing(.06,.17,.69,1.11,1.13,1.18,1.31,1.27,.85)},
  {x:-1.96,ring:bodyRing(.06,.18,.71,1.14,1.17,1.19,1.33,1.3,.87)},
  {x:-2.38,ring:bodyRing(.07,.19,.71,1.15,1.18,1.18,1.33,1.3,.86)},
  {x:-2.76,ring:bodyRing(.08,.2,.68,1.1,1.15,1.13,1.29,1.26,.82)},
  {x:-3.08,ring:bodyRing(.11,.21,.62,1.01,1.08,1.0,1.18,1.13,.68)},
  {x:-3.34,ring:bodyRing(.17,.24,.55,.9,.96,.72,1.0,.96,.53)},
];
const E91_CABIN_SHELL: LoftSection[] = [
  {x:1.22,ring:cabinRing(1.045,1.07,1.1,1.2,1.08,.72)},
  {x:.9,ring:cabinRing(1.05,1.37,1.48,1.2,1.03,.75)},
  {x:.55,ring:cabinRing(1.055,1.47,1.58,1.2,1.02,.76)},
  {x:-.3,ring:cabinRing(1.06,1.49,1.61,1.21,1.03,.77)},
  {x:-1.35,ring:cabinRing(1.07,1.49,1.6,1.22,1.04,.79)},
  {x:-2.14,ring:cabinRing(1.08,1.45,1.56,1.22,1.05,.8)},
  {x:-2.62,ring:cabinRing(1.075,1.36,1.47,1.18,.99,.75)},
  {x:-3.08,ring:cabinRing(1.03,1.07,1.1,1.03,.9,.61)},
];

function buildLoftGeometry(sections: LoftSection[], longitudinalSegments = 80) {
  const ringSize = sections[0].ring.length;
  const curves = Array.from({length:ringSize},(_,ringIndex)=>new THREE.CatmullRomCurve3(sections.map(section=>new THREE.Vector3(section.x,section.ring[ringIndex][0],section.ring[ringIndex][1])),false,"catmullrom",.2));
  const positions:number[]=[]; const indices:number[]=[];
  for(let row=0;row<=longitudinalSegments;row++){
    const t=row/longitudinalSegments;
    for(const curve of curves){const point=curve.getPoint(t);positions.push(point.x,point.y,point.z);}
  }
  for(let row=0;row<longitudinalSegments;row++)for(let column=0;column<ringSize;column++){
    const next=(column+1)%ringSize; const a=row*ringSize+column; const b=row*ringSize+next; const c=(row+1)*ringSize+next; const d=(row+1)*ringSize+column;
    indices.push(a,d,c,a,c,b);
  }
  const geometry=new THREE.BufferGeometry(); geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3)); geometry.setIndex(indices); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  return geometry;
}

function LoftMesh({sections,color,opacity,roughness=.18}: {sections:LoftSection[];color:string;opacity:number;roughness?:number}){
  const geometry=useMemo(()=>buildLoftGeometry(sections),[sections]);
  return <mesh geometry={geometry} castShadow receiveShadow><meshPhysicalMaterial color={color} metalness={.7} roughness={roughness} clearcoat={.86} clearcoatRoughness={.12} transparent={opacity<1} opacity={opacity} depthWrite={opacity>.35} side={THREE.DoubleSide}/></mesh>;
}

function ShapeSurface({commands,position,rotation=[0,0,0],color,opacity=1,metalness=.2,roughness=.12,emissive}: {commands:ShapeCommand[];position:[number,number,number];rotation?:[number,number,number];color:string;opacity?:number;metalness?:number;roughness?:number;emissive?:string}){
  const geometry=useMemo(()=>{const shape=new THREE.Shape();for(const command of commands){if(command[0]==="M")shape.moveTo(command[1],command[2]);else if(command[0]==="L")shape.lineTo(command[1],command[2]);else shape.quadraticCurveTo(command[1],command[2],command[3],command[4]);}shape.closePath();return new THREE.ShapeGeometry(shape,18);},[commands]);
  return <mesh geometry={geometry} position={position} rotation={rotation} renderOrder={2}><meshPhysicalMaterial color={color} emissive={emissive} emissiveIntensity={emissive?1.15:0} metalness={metalness} roughness={roughness} clearcoat={.7} transparent={opacity<1} opacity={opacity} depthWrite={opacity>.3} side={THREE.DoubleSide}/></mesh>;
}

function ExtrudedShapeSurface({commands,position,rotation=[0,0,0],color,depth=.055,opacity=1,metalness=.2,roughness=.12,emissive}: {commands:ShapeCommand[];position:[number,number,number];rotation?:[number,number,number];color:string;depth?:number;opacity?:number;metalness?:number;roughness?:number;emissive?:string}){
  const geometry=useMemo(()=>{const shape=new THREE.Shape();for(const command of commands){if(command[0]==="M")shape.moveTo(command[1],command[2]);else if(command[0]==="L")shape.lineTo(command[1],command[2]);else shape.quadraticCurveTo(command[1],command[2],command[3],command[4]);}shape.closePath();const result=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:3,curveSegments:24});result.translate(0,0,-depth*.5);result.computeVertexNormals();return result;},[commands,depth]);
  return <mesh geometry={geometry} position={position} rotation={rotation} castShadow renderOrder={2}><meshPhysicalMaterial color={color} emissive={emissive} emissiveIntensity={emissive?1.05:0} metalness={metalness} roughness={roughness} clearcoat={.74} transparent={opacity<1} opacity={opacity} depthWrite={opacity>.3}/></mesh>;
}

function QuadSurface({vertices,color,opacity}: {vertices:Array<[number,number,number]>;color:string;opacity:number}){
  const geometry=useMemo(()=>{const result=new THREE.BufferGeometry();result.setAttribute("position",new THREE.Float32BufferAttribute(vertices.flat(),3));result.setIndex([0,1,2,0,2,3]);result.computeVertexNormals();return result;},[vertices]);
  return <mesh geometry={geometry} renderOrder={2}><meshPhysicalMaterial color={color} metalness={.12} roughness={.045} clearcoat={.94} transmission={opacity > .25 ? .12 : 0} transparent opacity={opacity} depthWrite={opacity>.3} side={THREE.DoubleSide}/></mesh>;
}

const FRONT_GLASS:ShapeCommand[]=[["M",1.18,1.07],["Q",.98,1.34,.72,1.49],["Q",.3,1.58,-.19,1.54],["L",-.13,1.075]];
const REAR_GLASS:ShapeCommand[]=[["M",-.17,1.075],["Q",-.21,1.34,-.24,1.55],["Q",-.78,1.59,-1.34,1.56],["Q",-1.43,1.34,-1.49,1.18],["L",-1.33,1.07]];
const CARGO_GLASS:ShapeCommand[]=[["M",-1.42,1.07],["Q",-1.49,1.23,-1.52,1.53],["Q",-2.03,1.57,-2.42,1.48],["Q",-2.66,1.36,-2.82,1.12],["L",-2.48,1.08],["Q",-2.31,1.16,-2.16,1.25],["L",-1.65,1.25]];
const BODY_HOTSPOT:ShapeCommand[]=[["M",-3.28,.18],["L",-3.08,1.03],["L",1.34,1.08],["L",2.55,1.16],["L",3.14,.82],["L",3.14,.18]];
const KIDNEY:ShapeCommand[]=[["M",-.14,.21],["Q",-.02,.26,.13,.21],["Q",.15,.02,.105,-.19],["Q",0,-.245,-.11,-.19],["Q",-.16,.02,-.14,.21]];
const HEADLAMP:ShapeCommand[]=[["M",-.46,-.105],["Q",-.39,.17,-.08,.2],["Q",.25,.19,.5,.035],["Q",.39,-.14,.06,-.165]];
const LOWER_INTAKE:ShapeCommand[]=[["M",-.6,.075],["Q",0,.15,.6,.075],["L",.49,-.105],["Q",0,-.15,-.49,-.105]];
const REAR_LAMP_OUTER:ShapeCommand[]=[["M",-.17,.19],["Q",.02,.24,.24,.15],["L",.2,-.13],["Q",0,-.19,-.2,-.12]];
const REAR_LAMP_INNER:ShapeCommand[]=[["M",-.22,.12],["Q",.02,.16,.25,.1],["L",.21,-.1],["Q",-.02,-.14,-.24,-.08]];

function InvisibleSideTarget({region,side,selected,onSelect}: {region:string;side:number;selected:boolean;onSelect:(region:string)=>void}){
  return <Selectable region={region} selected={selected} onSelect={onSelect}><ShapeSurface commands={BODY_HOTSPOT} position={[0,0,side*1.315]} color="#ffffff" opacity={.001}/></Selectable>;
}

function E91Headlamp({side,opacity,paint}: {side:number;opacity:number;paint:string}){
  return <group position={[3.18,.995,side*.69]}>
    <ExtrudedShapeSurface commands={HEADLAMP} position={[-.01,0,0]} rotation={[0,side*Math.PI/2,0]} color="#10151b" depth={.075} roughness={.26}/>
    <ShapeSurface commands={HEADLAMP} position={[.03,0,0]} rotation={[0,side*Math.PI/2,0]} color="#dce8ef" opacity={opacity} roughness={.024} emissive="#a9c9e1"/>
    {[-.13,.13].map(offset=><group key={offset}><mesh position={[.016,.015,side*offset]} rotation={[0,Math.PI/2,0]}><torusGeometry args={[.105,.014,10,34]}/><meshPhysicalMaterial color="#f4f9ff" emissive="#c1e1f5" emissiveIntensity={2.25} roughness={.08} clearcoat={.8}/></mesh><mesh position={[.007,.015,side*offset]} rotation={[0,Math.PI/2,0]}><circleGeometry args={[.072,28]}/><meshStandardMaterial color="#2e3944" metalness={.66} roughness={.12}/></mesh></group>)}
    <mesh position={[.02,.01,side*.36]} rotation={[0,Math.PI/2,0]} scale={[1,.72,1]}><circleGeometry args={[.075,24]}/><meshStandardMaterial color="#d98b35" emissive="#8b420c" emissiveIntensity={.7}/></mesh>
    <Line points={[[.022,.16,side*-.41],[.022,.2,side*-.08],[.022,.14,side*.39],[.022,-.1,side*.42],[.022,-.155,side*.04],[.022,-.105,side*-.41]]} color="#eef4f8" lineWidth={1.05}/>
    <Line points={[[.03,.225,side*-.43],[-.01,.255,side*-.08],[-.05,.205,side*.43]]} color={paint} lineWidth={3.1}/>
  </group>;
}

function E91Mirror({ side, paint, opacity }: { side: number; paint: string; opacity: number }) {
  return <group position={[1.03,1.27,side*1.31]}>
    <mesh position={[0,0,side*.025]} scale={[1.35,.72,1]} castShadow><sphereGeometry args={[.18,32,20]}/><meshPhysicalMaterial color={paint} metalness={.68} roughness={.17} clearcoat={.82} clearcoatRoughness={.12} transparent opacity={opacity}/></mesh>
    <mesh position={[-.018,0,side*.185]} rotation={[0,side===1?0:Math.PI,0]} scale={[1.28,.68,1]}><circleGeometry args={[.13,32]}/><meshPhysicalMaterial color="#8ba0ae" metalness={.72} roughness={.04} clearcoat={1}/></mesh>
    <mesh position={[-.145,-.07,-side*.07]} rotation={[0,0,.35]}><cylinderGeometry args={[.03,.05,.22,14]}/><meshStandardMaterial color="#22272d" roughness={.34}/></mesh>
    <mesh position={[-.22,-.14,-side*.1]}><sphereGeometry args={[.06,16,10]}/><meshStandardMaterial color="#20252b" roughness={.36}/></mesh>
  </group>;
}

function E91RearLamp({ side, transparent }: { side: number; transparent: boolean }) {
  const opacity=transparent?.14:.96;
  return <group>
    <group position={[-3.34,.9,side*.91]}>
      <ExtrudedShapeSurface commands={REAR_LAMP_OUTER} position={[0,0,0]} rotation={[0,-side*Math.PI/2,0]} color="#a20b17" depth={.055} opacity={opacity} roughness={.035} emissive="#69030b"/>
      <Line points={[[.008,.18,side*-.16],[.008,.22,side*.03],[.008,.13,side*.23],[.008,-.12,side*.2],[.008,-.17,side*-.02],[.008,-.11,side*-.19]]} color="#e34952" lineWidth={1}/>
      <mesh position={[-.012,.015,side*.055]} rotation={[0,Math.PI/2,0]} scale={[1,.38,1]}><circleGeometry args={[.13,26]}/><meshStandardMaterial color="#ecedf0" emissive="#b5bec8" emissiveIntensity={.26}/></mesh>
    </group>
    <group position={[-3.325,.9,side*.58]}>
      <ExtrudedShapeSurface commands={REAR_LAMP_INNER} position={[0,0,0]} rotation={[0,-side*Math.PI/2,0]} color="#910912" depth={.05} opacity={opacity} roughness={.04} emissive="#570207"/>
      <mesh position={[-.012,.01,side*.025]} rotation={[0,Math.PI/2,0]} scale={[1,.32,1]}><circleGeometry args={[.12,24]}/><meshStandardMaterial color="#d9dde0" emissive="#919ca6" emissiveIntensity={.22}/></mesh>
    </group>
  </group>;
}

function E91Exterior({ selectedRegion, onSelectRegion, transparent }: { selectedRegion: string | null; onSelectRegion: (region: string) => void; transparent: boolean }) {
  const paint="#55585d"; const paintDark="#292d32"; const trim="#161a1f"; const opacity=transparent?.12:.99; const glassOpacity=transparent?.07:.74;
  return <group>
    <LoftMesh sections={E91_LOWER_SHELL} color={paint} opacity={opacity}/>
    <LoftMesh sections={E91_CABIN_SHELL} color={paint} opacity={opacity} roughness={.18}/>
    <InvisibleSideTarget region="left-side-body" side={1} selected={selectedRegion==="left-side-body"} onSelect={onSelectRegion}/>
    <InvisibleSideTarget region="right-side-body" side={-1} selected={selectedRegion==="right-side-body"} onSelect={onSelectRegion}/>

    {[-1,1].map(side=><group key={`side-${side}`} position={[0,0,side*1.19]}>
      <ShapeSurface commands={FRONT_GLASS} position={[0,0,0]} color="#101820" opacity={glassOpacity}/>
      <ShapeSurface commands={REAR_GLASS} position={[0,0,0]} color="#101820" opacity={glassOpacity}/>
      <ShapeSurface commands={CARGO_GLASS} position={[0,0,0]} color="#101820" opacity={glassOpacity}/>
      <Line points={[[2.98,.9,0],[1.25,1.065,0],[.46,1.07,0],[-.48,1.075,0],[-1.45,1.08,0],[-2.5,1.085,0],[-3.02,1.02,0]]} color={transparent?"#70757b":"#7d8186"} lineWidth={1.65}/>
      <Line points={[[1.2,1.07,0],[.98,1.36,0],[.69,1.51,0],[.28,1.575,0],[-1.37,1.575,0],[-2.13,1.54,0],[-2.78,1.13,0],[-2.49,1.075,0],[-2.16,1.25,0],[-1.65,1.25,0]]} color={transparent?"#80858a":"#b7bcc0"} lineWidth={1.2}/>
      <Line points={[[1.34,.24,0],[-2.83,.24,0]]} color={transparent?"#62666a":trim} lineWidth={1.8}/>
      {[.11,-1.39].map(x=><Line key={x} points={[[x,.25,0],[x,1.08,0]]} color={transparent?"#656a70":"#252a2f"} lineWidth={1.25}/>)}
      {[.1,-1.42].map(x=><mesh key={`pillar-${x}`} position={[x,1.36,.008]}><boxGeometry args={[.065,.55,.035]}/><meshStandardMaterial color={trim} roughness={.25} transparent opacity={opacity}/></mesh>)}
      {[.25,-1.12].map(x=><RoundedBox key={x} args={[.3,.035,.032]} radius={.016} smoothness={2} position={[x,.96,.025]}><meshStandardMaterial color="#a8adb1" metalness={.92} roughness={.14} transparent opacity={opacity}/></RoundedBox>)}
      {[2,-1.95].map(x=><mesh key={x} position={[x,.08,.035]}><torusGeometry args={[.555,.025,10,56,Math.PI]}/><meshStandardMaterial color={paint} metalness={.67} roughness={.2} transparent opacity={opacity}/></mesh>)}
      <RoundedBox args={[4.42,.12,.1]} radius={.045} smoothness={3} position={[-.57,.16,.015]}><meshPhysicalMaterial color={paintDark} metalness={.42} roughness={.24} clearcoat={.46} transparent opacity={opacity}/></RoundedBox>
      <Line points={[[2.76,.74,.01],[1.3,.83,.01],[-.08,.84,.01],[-1.47,.86,.01],[-2.15,.89,.01],[-2.78,.81,.01]]} color={transparent?"#757a80":"#34383d"} lineWidth={1.05}/>
      <Line points={[[2.64,.62,.012],[1.38,.69,.012],[.12,.7,.012],[-1.39,.72,.012],[-2.54,.74,.012]]} color={transparent?"#656b70":"#666a70"} lineWidth={.55}/>
    </group>)}

    <QuadSurface vertices={[[1.22,1.07,-1.02],[1.22,1.07,1.02],[.69,1.51,.76],[.69,1.51,-.76]]} color="#101a22" opacity={glassOpacity}/>
    <Selectable region="tailgate" selected={selectedRegion==="tailgate"} onSelect={onSelectRegion}>
      <QuadSurface vertices={[[-3.19,1.05,1.0],[-3.19,1.05,-1.0],[-2.63,1.47,-.75],[-2.63,1.47,.75]]} color="#0d161e" opacity={glassOpacity}/>
      <mesh position={[-3.25,.89,0]}><boxGeometry args={[.045,.23,.72]}/><meshStandardMaterial color={paintDark} metalness={.62} roughness={.2} transparent opacity={opacity}/></mesh>
      <mesh position={[-3.265,.99,0]}><boxGeometry args={[.02,.025,.25]}/><meshStandardMaterial color="#b8bdc2" metalness={.92}/></mesh>
      <mesh position={[-3.258,1.3,.03]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.018,.018,.64,10]}/><meshStandardMaterial color="#20252b" metalness={.5}/></mesh>
      <mesh position={[-3.272,1.03,0]} rotation={[0,Math.PI/2,0]}><torusGeometry args={[.065,.014,10,28]}/><meshStandardMaterial color="#d5d8db" metalness={.9} roughness={.14}/></mesh>
      <Line points={[[-3.352,.28,-1.02],[-3.35,1.04,-1.02],[-3.14,1.44,-.76],[-2.72,1.55,-.64]]} color={transparent?"#71767b":"#30343a"} lineWidth={.9}/>
      <Line points={[[-3.352,.28,1.02],[-3.35,1.04,1.02],[-3.14,1.44,.76],[-2.72,1.55,.64]]} color={transparent?"#71767b":"#30343a"} lineWidth={.9}/>
      <Line points={[[-3.352,.28,-1.02],[-3.37,.25,0],[-3.352,.28,1.02]]} color={transparent?"#71767b":"#30343a"} lineWidth={.9}/>
    </Selectable>

    <Line points={[[3.22,1.0,-.055],[3.02,1.11,-.08],[2.56,1.17,-.18],[1.48,1.19,-.42]]} color={transparent?"#7a7f84":"#303338"} lineWidth={1.15}/>
    <Line points={[[3.22,1.0,.055],[3.02,1.11,.08],[2.56,1.17,.18],[1.48,1.19,.42]]} color={transparent?"#7a7f84":"#303338"} lineWidth={1.15}/>
    <Line points={[[3.19,.96,-.44],[2.88,1.08,-.57],[2.38,1.15,-.68],[1.5,1.17,-.78]]} color={transparent?"#777c82":"#62666b"} lineWidth={.8}/>
    <Line points={[[3.19,.96,.44],[2.88,1.08,.57],[2.38,1.15,.68],[1.5,1.17,.78]]} color={transparent?"#777c82":"#62666b"} lineWidth={.8}/>

    <Selectable region="front-bumper" selected={selectedRegion==="front-bumper"} onSelect={onSelectRegion}>
      {[-.155,.155].map((z,index)=><group key={z} position={[3.205,.82,z]} rotation={[0,0,index===0?-.035:.035]}><ExtrudedShapeSurface commands={KIDNEY} position={[0,0,0]} rotation={[0,Math.PI/2,0]} color="#080a0c" depth={.065} metalness={.35} roughness={.22}/><Line points={[[.035,.2,-.14],[.04,.25,0],[.035,.2,.13],[.035,-.19,.105],[.04,-.245,0],[.035,-.19,-.11],[.035,.2,-.14]]} color="#d6dade" lineWidth={1.75}/>{[-.075,-.037,0,.037,.075].map(slat=><mesh key={slat} position={[.043,0,slat]}><boxGeometry args={[.034,.36,.012]}/><meshPhysicalMaterial color="#15181c" metalness={.65} roughness={.19} clearcoat={.35}/></mesh>)}</group>)}
      <ExtrudedShapeSurface commands={LOWER_INTAKE} position={[3.205,.4,0]} rotation={[0,Math.PI/2,0]} color="#080a0d" depth={.075} roughness={.38}/>
      {[-.44,-.22,0,.22,.44].map(z=><mesh key={`intake-slat-${z}`} position={[3.247,.4,z]}><boxGeometry args={[.022,.18,.014]}/><meshStandardMaterial color="#292e34" metalness={.35} roughness={.32}/></mesh>)}
      {[-.8,.8].map(z=><group key={z} position={[3.21,.43,z]}><mesh rotation={[0,Math.PI/2,0]}><torusGeometry args={[.13,.04,12,40]}/><meshStandardMaterial color="#111419" roughness={.4}/></mesh><mesh position={[.025,0,0]} rotation={[0,Math.PI/2,0]}><circleGeometry args={[.077,32]}/><meshPhysicalMaterial color="#d9e5ed" emissive="#abc9dc" emissiveIntensity={.5} roughness={.035} clearcoat={.82}/></mesh><Line points={[[.03,.14,-.14],[.03,.17,0],[.03,.14,.14],[.03,-.14,.14],[.03,-.17,0],[.03,-.14,-.14],[.03,.14,-.14]]} color={paintDark} lineWidth={2.1}/></group>)}
      <Line points={[[3.24,.67,-1.03],[3.26,.61,-.68],[3.27,.58,0],[3.26,.61,.68],[3.24,.67,1.03]]} color={transparent?"#73787d":"#32363b"} lineWidth={.75}/>
    </Selectable>
    <Selectable region="headlights" selected={selectedRegion==="headlights"} onSelect={onSelectRegion}>{[-1,1].map(side=><E91Headlamp key={side} side={side} opacity={transparent?.12:.91} paint={paint}/>)}</Selectable>
    <Selectable region="headlight-washers" selected={selectedRegion==="headlight-washers"} onSelect={onSelectRegion}>{[-.58,.58].map(z=><mesh key={z} position={[3.225,.7,z]}><boxGeometry args={[.022,.05,.2]}/><meshStandardMaterial color={paintDark} metalness={.62}/></mesh>)}</Selectable>
    <Selectable region="rear-bumper" selected={selectedRegion==="rear-bumper"} onSelect={onSelectRegion}><RoundedBox args={[.26,.46,2.14]} radius={.15} smoothness={8} position={[-3.3,.44,0]}><meshPhysicalMaterial color={paint} metalness={.66} roughness={.19} clearcoat={.82} transparent opacity={opacity}/></RoundedBox><mesh position={[-3.445,.3,0]}><boxGeometry args={[.025,.075,.96]}/><meshStandardMaterial color="#202328"/></mesh><RoundedBox args={[.045,.25,.84]} radius={.045} smoothness={6} position={[-3.443,.68,0]}><meshStandardMaterial color="#30343a" roughness={.32}/></RoundedBox><mesh position={[-3.468,.68,0]} rotation={[0,Math.PI/2,0]}><planeGeometry args={[.53,.13]}/><meshPhysicalMaterial color="#e7e9eb" roughness={.25} clearcoat={.32}/></mesh></Selectable>
    <Selectable region="rear-lights" selected={selectedRegion==="rear-lights"} onSelect={onSelectRegion}>{[-1,1].map(side=><E91RearLamp key={side} side={side} transparent={transparent}/>)}</Selectable>

    <Selectable region="pdc" selected={selectedRegion==="pdc"} onSelect={onSelectRegion}>{[-.74,-.25,.25,.74].map(z=><mesh key={`fpdc-${z}`} position={[3.235,.53,z]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.032,.032,.018,18]}/><meshStandardMaterial color={paintDark}/></mesh>)}{[-.74,-.25,.25,.74].map(z=><mesh key={`rpdc-${z}`} position={[-3.45,.49,z]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.032,.032,.018,18]}/><meshStandardMaterial color={paintDark}/></mesh>)}</Selectable>
    <Selectable region="mirrors" selected={selectedRegion==="mirrors"} onSelect={onSelectRegion}>{[-1,1].map(side=><E91Mirror key={side} side={side} paint={paint} opacity={opacity}/>)}</Selectable>
    <Selectable region="panorama-roof" selected={selectedRegion==="panorama-roof"} onSelect={onSelectRegion}><RoundedBox args={[2.05,.035,1.25]} radius={.055} smoothness={5} position={[-.62,1.615,0]} rotation={[0,0,.005]}><meshPhysicalMaterial color="#05080c" roughness={.04} clearcoat={.94} transparent opacity={transparent?.06:.87}/></RoundedBox><mesh position={[-.52,1.636,0]}><boxGeometry args={[.035,.012,1.26]}/><meshStandardMaterial color="#50565c" metalness={.78}/></mesh></Selectable>
    <Selectable region="roof-rails" selected={selectedRegion==="roof-rails"} onSelect={onSelectRegion}>{[-.77,.77].map(z=><group key={z}><mesh position={[-.76,1.675,z]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.022,.022,2.96,14]}/><meshStandardMaterial color="#92979c" metalness={.92} roughness={.15}/></mesh>{[-2.14,.55].map(x=><mesh key={x} position={[x,1.64,z]}><boxGeometry args={[.06,.1,.055]}/><meshStandardMaterial color="#656a70" metalness={.8}/></mesh>)}</group>)}</Selectable>
    <mesh position={[-3.18,.26,-.46]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.06,.055,.62,14]}/><meshStandardMaterial color="#878a8d" metalness={.78}/></mesh>
  </group>;
}

function CameraRig({ preset, focusTarget }: { preset: CameraPreset; focusTarget?: MeshTarget | null }) {
  const { camera } = useThree();
  const controls = useRef<{ target: THREE.Vector3; update: () => void } | null>(null);
  const desired = useRef(new THREE.Vector3(7.2, 4.4, 8.5));
  const target = useRef(new THREE.Vector3(0, 0.55, 0));
  const moving = useRef(false);
  const presetMap = useMemo<Record<CameraPreset, [number, number, number]>>(() => ({
    perspective: [7.2, 4.4, 8.5], front: [10, 1.35, 0], rear: [-10, 1.35, 0], left: [0, 1.8, 10], right: [0, 1.8, -10], top: [0, 11, 0.01], underside: [0, -8, 0.01],
  }), []);

  useEffect(() => {
    const position = focusTarget?.camera ?? presetMap[preset];
    const look = focusTarget?.target ?? [0, 0.55, 0];
    desired.current.set(...position); target.current.set(...look); moving.current = true;
  }, [preset, focusTarget, presetMap]);

  useFrame(() => {
    if (!moving.current) return;
    camera.position.lerp(desired.current, 0.085);
    if (controls.current) controls.current.target.lerp(target.current, 0.1);
    controls.current?.update();
    if (camera.position.distanceTo(desired.current) < 0.025) moving.current = false;
  });

  return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.08} minDistance={3.2} maxDistance={18} maxPolarAngle={Math.PI * 0.96} />;
}

function TechnicalWagon({ selectedRegion, onSelectRegion, visibility, explode, maintenanceMode }: Omit<Props, "preset" | "focusTarget">) {
  const bodyOffset = explode * 1.2;
  const engineOffset = explode * 1.5;
  const driveOffset = explode * 0.9;
  const axleOffset = explode * 1.05;
  const electricalOffset = explode * 1.8;
  return (
    <group rotation={[0, 0, 0]}>
      {visibility.body && <group position={[0, bodyOffset, 0]}>
        <E91Exterior selectedRegion={selectedRegion} onSelectRegion={onSelectRegion} transparent={visibility.transparentBody} />
      </group>}

      {visibility.engine && <group position={[engineOffset, -explode * 0.25, 0]}>
        <Selectable region="engine-bay" selected={selectedRegion === "engine-bay"} onSelect={onSelectRegion}>
          <RoundedBox args={[1.55, 0.92, 1.18]} radius={0.12} smoothness={2} position={[1.65, 0.8, 0]} castShadow><meshStandardMaterial color="#6e7681" metalness={0.68} roughness={0.38} /></RoundedBox>
          <mesh position={[1.62, 1.36, 0]}><boxGeometry args={[1.3, 0.2, 0.85]} /><meshStandardMaterial color="#171b21" /></mesh>
        </Selectable>
        <Selectable region="radiator" selected={selectedRegion === "radiator"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.16, 0.86, 1.38]} radius={0.04} smoothness={2} position={[2.72, 0.7, 0]}><meshStandardMaterial color="#4d7188" metalness={0.62} roughness={0.38} /></RoundedBox>
          {[-0.46, -0.23, 0, 0.23, 0.46].map((z) => <mesh key={`radiator-fin-${z}`} position={[2.815, 0.7, z]}><boxGeometry args={[0.018, 0.7, 0.035]} /><meshStandardMaterial color="#91a9b7" metalness={0.75} roughness={0.3} /></mesh>)}
        </Selectable>
        <Selectable region="cooling-fan" selected={selectedRegion === "cooling-fan"} onSelect={onSelectRegion}>
          <mesh position={[2.54, 0.7, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.42, 0.045, 10, 32]} /><meshStandardMaterial color="#415463" metalness={0.42} roughness={0.48} /></mesh>
          <mesh position={[2.54, 0.7, 0]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[0.1, 0.1, 0.1, 18]} /><meshStandardMaterial color="#668596" metalness={0.5} /></mesh>
        </Selectable>
        <Selectable region="thermostat-housing" selected={selectedRegion === "thermostat-housing"} onSelect={onSelectRegion}>
          <mesh position={[2.12, 0.88, 0.22]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.14, 0.14, 0.38, 16]} /><meshStandardMaterial color="#69a2b5" metalness={0.48} roughness={0.4} /></mesh>
        </Selectable>
        <Selectable region="water-pump" selected={selectedRegion === "water-pump"} onSelect={onSelectRegion}>
          <mesh position={[1.91, 0.52, 0.14]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 0.16, 18]} /><meshStandardMaterial color="#7d8992" metalness={0.72} roughness={0.34} /></mesh>
          <mesh position={[1.91, 0.39, 0.14]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.16, 0.025, 8, 20]} /><meshStandardMaterial color="#a5adb6" metalness={0.8} /></mesh>
        </Selectable>
        <Selectable region="expansion-tank" selected={selectedRegion === "expansion-tank"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.38, 0.6, 0.32]} radius={0.08} smoothness={2} position={[2.28, 1.14, -0.58]}><meshPhysicalMaterial color="#b9c4c2" roughness={0.35} transparent opacity={0.68} /></RoundedBox>
          <mesh position={[2.28, 1.46, -0.58]}><cylinderGeometry args={[0.12, 0.12, 0.08, 18]} /><meshStandardMaterial color="#242d37" roughness={0.55} /></mesh>
          <mesh position={[2.28, 0.83, -0.58]}><sphereGeometry args={[0.065, 14, 10]} /><meshStandardMaterial color="#6ab3c7" emissive="#174452" emissiveIntensity={0.65} /></mesh>
        </Selectable>
        <Selectable region="coolant-hoses" selected={selectedRegion === "coolant-hoses" || selectedRegion === "cooling-system"} onSelect={onSelectRegion}>
          <mesh position={[2.2, 1.07, 0.25]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.055, 0.055, 0.86, 14]} /><meshStandardMaterial color="#31576a" roughness={0.58} /></mesh>
          <mesh position={[2.19, 0.48, 0.18]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.065, 0.065, 0.92, 14]} /><meshStandardMaterial color="#31576a" roughness={0.58} /></mesh>
          <mesh position={[2.31, 1.02, -0.42]} rotation={[0, 0, 0.35]}><cylinderGeometry args={[0.045, 0.045, 0.7, 12]} /><meshStandardMaterial color="#31576a" roughness={0.58} /></mesh>
        </Selectable>
        <Selectable region="intake-system" selected={selectedRegion === "intake-system"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.58, 0.36, 0.48]} radius={0.08} smoothness={2} position={[2.1, 1.35, 0.48]}><meshStandardMaterial color="#242d38" roughness={0.72} /></RoundedBox>
          <mesh position={[1.62, 1.45, 0.32]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.13, 0.72, 14]} /><meshStandardMaterial color="#27333e" /></mesh>
        </Selectable>
        <Selectable region="turbocharger" selected={selectedRegion === "turbocharger"} onSelect={onSelectRegion}>
          <mesh position={[1.22, 0.82, -0.62]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.1, 10, 24]} /><meshStandardMaterial color="#957f69" metalness={0.7} roughness={0.36} /></mesh>
        </Selectable>
        <Selectable region="turbo-actuator" selected={selectedRegion === "turbo-actuator"} onSelect={onSelectRegion}>
          <mesh position={[1.08, 0.99, -0.64]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.12, 16]} /><meshStandardMaterial color="#647486" metalness={0.48} roughness={0.4} /></mesh>
          <mesh position={[1.15, 0.91, -0.63]} rotation={[0, 0, -0.55]}><cylinderGeometry args={[0.015, 0.015, 0.25, 8]} /><meshStandardMaterial color="#b4a58c" metalness={0.65} /></mesh>
        </Selectable>
        <Selectable region="turbo-mount" selected={selectedRegion === "turbo-mount"} onSelect={onSelectRegion}>
          <mesh position={[1.18, 0.57, -0.61]} rotation={[0, 0, 0.18]}><boxGeometry args={[0.1, 0.38, 0.17]} /><meshStandardMaterial color="#747d85" metalness={0.68} roughness={0.38} /></mesh>
        </Selectable>
        <Selectable region="turbo-heat-shield" selected={selectedRegion === "turbo-heat-shield"} onSelect={onSelectRegion}>
          <mesh position={[0.98, 0.81, -0.78]} rotation={[0.12, 0.2, 0]}><boxGeometry args={[0.48, 0.42, 0.035]} /><meshStandardMaterial color="#c0b79e" metalness={0.72} roughness={0.3} /></mesh>
        </Selectable>
        <Selectable region="exhaust-manifold" selected={selectedRegion === "exhaust-manifold"} onSelect={onSelectRegion}>
          <mesh position={[1.12, 0.86, -0.39]} rotation={[0, 0, Math.PI / 2]}><boxGeometry args={[0.22, 0.26, 0.68]} /><meshStandardMaterial color="#8a6950" metalness={0.7} roughness={0.46} /></mesh>
          {[-0.58, -0.44, -0.3, -0.16].map((z) => <mesh key={`manifold-runner-${z}`} position={[1.31, 0.91, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.06, 0.3, 10]} /><meshStandardMaterial color="#816148" metalness={0.68} roughness={0.5} /></mesh>)}
        </Selectable>
        <Selectable region="charge-air-system" selected={selectedRegion === "charge-air-system"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.22, 0.34, 1.3]} radius={0.04} smoothness={2} position={[2.92, 0.32, 0]}><meshStandardMaterial color="#5d7082" metalness={0.68} /></RoundedBox>
          <mesh position={[2.03, 0.42, -0.55]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.09, 0.09, 1.55, 14]} /><meshStandardMaterial color="#2d3e4b" /></mesh>
        </Selectable>
        <Selectable region="egr-system" selected={selectedRegion === "egr-system"} onSelect={onSelectRegion}>
          <mesh position={[1.5, 1.2, -0.34]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.13, 0.16, 0.42, 14]} /><meshStandardMaterial color="#8c7966" metalness={0.55} roughness={0.45} /></mesh>
        </Selectable>
        <Selectable region="egr-cooler" selected={selectedRegion === "egr-cooler"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.52, 0.2, 0.24]} radius={0.05} smoothness={2} position={[1.55, 1.02, -0.47]}><meshStandardMaterial color="#927f6b" metalness={0.58} roughness={0.4} /></RoundedBox>
        </Selectable>
        <Selectable region="egr-cooler-pipe" selected={selectedRegion === "egr-cooler-pipe"} onSelect={onSelectRegion}>
          <mesh position={[1.82, 1.03, -0.47]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.055, 0.055, 0.27, 12]} /><meshStandardMaterial color="#426b78" metalness={0.4} roughness={0.44} /></mesh>
          <mesh position={[1.93, 1.03, -0.47]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.07, 0.016, 8, 18]} /><meshStandardMaterial color="#6cb5c5" /></mesh>
        </Selectable>
        <Selectable region="egr-valve" selected={selectedRegion === "egr-valve"} onSelect={onSelectRegion}>
          <mesh position={[1.78, 1.1, -0.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.13, 0.16, 0.25, 14]} /><meshStandardMaterial color="#a1856b" metalness={0.55} roughness={0.43} /></mesh>
          <RoundedBox args={[0.2, 0.25, 0.22]} radius={0.04} smoothness={2} position={[1.96, 1.1, -0.18]}><meshStandardMaterial color="#5b6673" metalness={0.4} roughness={0.46} /></RoundedBox>
        </Selectable>
        <Selectable region="vacuum-components" selected={selectedRegion === "vacuum-components"} onSelect={onSelectRegion}>
          <mesh position={[1.53, 1.26, -0.06]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.12, 16]} /><meshStandardMaterial color="#617182" metalness={0.4} /></mesh>
          <RoundedBox args={[0.18, 0.22, 0.15]} radius={0.03} smoothness={2} position={[1.29, 1.26, -0.14]}><meshStandardMaterial color="#4c7189" emissive="#133142" emissiveIntensity={0.5} /></RoundedBox>
          <mesh position={[1.42, 1.28, -0.1]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 0.36, 8]} /><meshStandardMaterial color="#e8e7d9" /></mesh>
        </Selectable>
        <Selectable region="egr-vacuum-control" selected={selectedRegion === "egr-vacuum-control"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.2, 0.24, 0.16]} radius={0.03} smoothness={2} position={[1.2, 1.36, -0.3]}><meshStandardMaterial color="#477f98" emissive="#123b4a" emissiveIntensity={0.55} /></RoundedBox>
          <mesh position={[1.43, 1.35, -0.29]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.017, 0.017, 0.38, 8]} /><meshStandardMaterial color="#4b5862" /></mesh>
          <mesh position={[1.36, 1.3, -0.34]} rotation={[0, 0, 0.9]}><cylinderGeometry args={[0.017, 0.017, 0.32, 8]} /><meshStandardMaterial color="#4e77a4" /></mesh>
        </Selectable>
        <Selectable region="fuel-system" selected={selectedRegion === "fuel-system"} onSelect={onSelectRegion}>
          <mesh position={[1.54, 1.24, 0.4]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.055, 0.72, 12]} /><meshStandardMaterial color="#b69252" metalness={0.7} /></mesh>
        </Selectable>
        <Selectable region="engine-sensors" selected={selectedRegion === "engine-sensors"} onSelect={onSelectRegion}>
          <mesh position={[1.18, 0.55, -0.38]}><sphereGeometry args={[0.12, 14, 10]} /><meshStandardMaterial color="#6ab3c7" emissive="#174452" emissiveIntensity={0.8} /></mesh>
        </Selectable>
        <Selectable region="alternator" selected={selectedRegion === "alternator"} onSelect={onSelectRegion}>
          <mesh position={[1.33, 0.58, 0.54]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 0.24, 16]} /><meshStandardMaterial color="#8c949d" metalness={0.76} /></mesh>
        </Selectable>
        <Selectable region="starter" selected={selectedRegion === "starter"} onSelect={onSelectRegion}>
          <mesh position={[0.98, 0.5, -0.34]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 0.42, 14]} /><meshStandardMaterial color="#6c747d" metalness={0.7} /></mesh>
        </Selectable>
        <Selectable region="ac-compressor" selected={selectedRegion === "ac-compressor"} onSelect={onSelectRegion}>
          <mesh position={[1.76, 0.38, 0.57]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.28, 16]} /><meshStandardMaterial color="#4f8a91" metalness={0.55} /></mesh>
        </Selectable>
        <Selectable region="power-steering-pump" selected={selectedRegion === "power-steering-pump"} onSelect={onSelectRegion}>
          <mesh position={[1.45, 0.52, 0.58]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.14, 0.14, 0.22, 16]} /><meshStandardMaterial color="#b8894f" metalness={0.7} roughness={0.32} /></mesh>
          <mesh position={[1.45, 0.39, 0.58]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.13, 0.022, 8, 20]} /><meshStandardMaterial color="#d1a262" metalness={0.76} /></mesh>
        </Selectable>
        <Selectable region="power-steering-reservoir" selected={selectedRegion === "power-steering-reservoir"} onSelect={onSelectRegion}>
          <mesh position={[1.78, 1.28, 0.58]}><cylinderGeometry args={[0.14, 0.16, 0.34, 16]} /><meshStandardMaterial color="#4d5965" roughness={0.58} /></mesh>
          <mesh position={[1.78, 1.48, 0.58]}><cylinderGeometry args={[0.12, 0.12, 0.07, 16]} /><meshStandardMaterial color="#1d252e" /></mesh>
        </Selectable>
        <Selectable region="power-steering-pressure-hose" selected={selectedRegion === "power-steering-pressure-hose"} onSelect={onSelectRegion}>
          <mesh position={[1.76, 0.65, 0.38]} rotation={[0, 0, -0.52]}><cylinderGeometry args={[0.025, 0.025, 0.78, 10]} /><meshStandardMaterial color="#b78f5c" metalness={0.42} /></mesh>
        </Selectable>
        <Selectable region="power-steering-return-line" selected={selectedRegion === "power-steering-return-line"} onSelect={onSelectRegion}>
          <mesh position={[1.72, 0.85, 0.48]} rotation={[0, 0, 0.22]}><cylinderGeometry args={[0.022, 0.022, 0.82, 10]} /><meshStandardMaterial color="#426c76" /></mesh>
        </Selectable>
        <Selectable region="power-steering-cooler" selected={selectedRegion === "power-steering-cooler"} onSelect={onSelectRegion}>
          <mesh position={[2.9, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.48, 0.025, 8, 28, Math.PI]} /><meshStandardMaterial color="#9a754b" metalness={0.68} roughness={0.38} /></mesh>
        </Selectable>
        <Selectable region="engine-electrical" selected={selectedRegion === "engine-electrical"} onSelect={onSelectRegion}>
          <mesh position={[1.35, 1.05 + electricalOffset * 0.3, -0.72]} castShadow><boxGeometry args={[0.46, 0.28, 0.34]} /><meshStandardMaterial color="#b8a33f" emissive="#453a12" /></mesh>
        </Selectable>
        <Selectable region="dde" selected={selectedRegion === "dde"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.38, 0.18, 0.3]} radius={0.03} smoothness={2} position={[0.96, 1.3 + electricalOffset * 0.28, -0.72]}><meshStandardMaterial color="#c4a246" emissive="#463309" emissiveIntensity={0.5} /></RoundedBox>
        </Selectable>
      </group>}

      {visibility.drivetrain && <group position={[0, -driveOffset, 0]}>
        <Selectable region="dual-mass-flywheel" selected={selectedRegion === "dual-mass-flywheel"} onSelect={onSelectRegion}>
          <mesh position={[1.31, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[0.39, 0.39, 0.13, 28]} /><meshStandardMaterial color="#707a83" metalness={0.82} roughness={0.26} /></mesh>
          <mesh position={[1.31, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.33, 0.035, 10, 28]} /><meshStandardMaterial color="#b89558" metalness={0.74} /></mesh>
        </Selectable>
        <Selectable region="clutch-disc" selected={selectedRegion === "clutch-disc" || selectedRegion === "clutch-assembly" || selectedRegion === "clutch"} onSelect={onSelectRegion}>
          <mesh position={[1.18, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[0.31, 0.31, 0.055, 24]} /><meshStandardMaterial color="#4b5661" metalness={0.38} roughness={0.72} /></mesh>
        </Selectable>
        <Selectable region="clutch-pressure-plate" selected={selectedRegion === "clutch-pressure-plate" || selectedRegion === "clutch-assembly"} onSelect={onSelectRegion}>
          <mesh position={[1.09, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[0.36, 0.34, 0.13, 24]} /><meshStandardMaterial color="#9b7351" metalness={0.65} roughness={0.4} /></mesh>
          <mesh position={[1.01, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.19, 0.055, 10, 24]} /><meshStandardMaterial color="#c5a05f" metalness={0.72} /></mesh>
        </Selectable>
        <Selectable region="clutch-release-bearing" selected={selectedRegion === "clutch-release-bearing"} onSelect={onSelectRegion}>
          <mesh position={[0.96, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.13, 0.045, 10, 24]} /><meshStandardMaterial color="#d4d9de" metalness={0.9} roughness={0.2} /></mesh>
        </Selectable>
        <Selectable region="clutch-release-fork" selected={selectedRegion === "clutch-release-fork"} onSelect={onSelectRegion}>
          <mesh position={[0.98, 0.48, 0.1]} rotation={[0, 0, -0.2]}><boxGeometry args={[0.28, 0.055, 0.065]} /><meshStandardMaterial color="#b7bec5" metalness={0.82} /></mesh>
        </Selectable>
        <Selectable region="bellhousing" selected={selectedRegion === "bellhousing"} onSelect={onSelectRegion}>
          <mesh position={[0.88, 0.42, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.49, 0.58, 20, 1, true]} /><meshStandardMaterial color="#7d858e" metalness={0.7} roughness={0.38} transparent opacity={0.38} side={2} /></mesh>
        </Selectable>
        <Selectable region="manual-gearbox" selected={selectedRegion === "manual-gearbox" || selectedRegion === "transmission"} onSelect={onSelectRegion}>
          <mesh position={[0.46, 0.38, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><coneGeometry args={[0.43, 0.92, 16]} /><meshStandardMaterial color="#727985" metalness={0.72} roughness={0.35} /></mesh>
          <mesh position={[0.08, 0.35, 0]}><boxGeometry args={[0.5, 0.46, 0.5]} /><meshStandardMaterial color="#69727e" metalness={0.7} roughness={0.38} /></mesh>
        </Selectable>
        <Selectable region="clutch-slave-cylinder" selected={selectedRegion === "clutch-slave-cylinder"} onSelect={onSelectRegion}>
          <mesh position={[0.84, 0.52, 0.35]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.08, 0.32, 14]} /><meshStandardMaterial color="#aeb7bf" metalness={0.76} /></mesh>
        </Selectable>
        <Selectable region="clutch-hydraulic-line" selected={selectedRegion === "clutch-hydraulic-line"} onSelect={onSelectRegion}>
          <mesh position={[0.75, 0.69, 0.37]} rotation={[0, 0, 0.7]}><cylinderGeometry args={[0.018, 0.018, 0.65, 10]} /><meshStandardMaterial color="#688ca8" metalness={0.55} /></mesh>
        </Selectable>
        <Selectable region="gearbox-mounts" selected={selectedRegion === "gearbox-mounts"} onSelect={onSelectRegion}>
          {[-0.27, 0.27].map((z) => <mesh key={z} position={[0.02, 0.13, z]}><cylinderGeometry args={[0.09, 0.1, 0.18, 14]} /><meshStandardMaterial color="#4d4037" roughness={0.75} /></mesh>)}
        </Selectable>
        <Selectable region="gearbox-crossmember" selected={selectedRegion === "gearbox-crossmember"} onSelect={onSelectRegion}>
          <mesh position={[0.02, 0.03, 0]}><boxGeometry args={[0.19, 0.1, 0.95]} /><meshStandardMaterial color="#596775" metalness={0.68} /></mesh>
        </Selectable>
        <Selectable region="shift-linkage" selected={selectedRegion === "shift-linkage"} onSelect={onSelectRegion}>
          <mesh position={[0.28, 0.78, 0]} rotation={[0, 0, 0.15]}><boxGeometry args={[0.86, 0.055, 0.12]} /><meshStandardMaterial color="#af9161" metalness={0.62} /></mesh>
        </Selectable>
        <Selectable region="selector-rod" selected={selectedRegion === "selector-rod"} onSelect={onSelectRegion}>
          <mesh position={[0.29, 0.66, 0.09]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.72, 10]} /><meshStandardMaterial color="#d0b06f" metalness={0.72} /></mesh>
        </Selectable>
        <Selectable region="gear-lever" selected={selectedRegion === "gear-lever"} onSelect={onSelectRegion}>
          <mesh position={[0.05, 1.09, 0]} rotation={[0, 0, -0.08]}><cylinderGeometry args={[0.035, 0.045, 0.56, 12]} /><meshStandardMaterial color="#c6cbd0" metalness={0.8} /></mesh>
          <mesh position={[0.025, 1.39, 0]}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color="#202a34" roughness={0.48} /></mesh>
        </Selectable>
        <Selectable region="gearbox-output-flange" selected={selectedRegion === "gearbox-output-flange"} onSelect={onSelectRegion}>
          <mesh position={[-0.08, 0.27, 0]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[0.24, 0.24, 0.12, 18]} /><meshStandardMaterial color="#89929c" metalness={0.78} roughness={0.28} /></mesh>
        </Selectable>
        <Selectable region="gearbox-flex-disc" selected={selectedRegion === "gearbox-flex-disc"} onSelect={onSelectRegion}>
          <mesh position={[-0.18, 0.27, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.19, 0.07, 10, 22]} /><meshStandardMaterial color="#b16e43" roughness={0.55} /></mesh>
        </Selectable>
        <Selectable region="gearbox-output-centering" selected={selectedRegion === "gearbox-output-centering"} onSelect={onSelectRegion}>
          <mesh position={[-0.18, 0.27, 0]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[0.055, 0.055, 0.17, 14]} /><meshStandardMaterial color="#d5b978" metalness={0.72} /></mesh>
        </Selectable>
        <Selectable region="propeller-shaft-front" selected={selectedRegion === "propeller-shaft-front" || selectedRegion === "propeller-shaft" || selectedRegion === "driveshaft"} onSelect={onSelectRegion}>
          <mesh position={[-0.48, 0.25, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.105, 0.105, 0.58, 16]} /><meshStandardMaterial color="#9aa1aa" metalness={0.75} roughness={0.28} /></mesh>
        </Selectable>
        <Selectable region="propeller-shaft-joints" selected={selectedRegion === "propeller-shaft-joints"} onSelect={onSelectRegion}>
          <mesh position={[-0.78, 0.24, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.13, 0.035, 8, 18]} /><meshStandardMaterial color="#d4a35e" metalness={0.66} /></mesh>
          <mesh position={[-1.42, 0.22, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.13, 0.035, 8, 18]} /><meshStandardMaterial color="#d4a35e" metalness={0.66} /></mesh>
        </Selectable>
        <Selectable region="center-support-bearing" selected={selectedRegion === "center-support-bearing"} onSelect={onSelectRegion}>
          <mesh position={[-0.78, 0.24, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.18, 0.038, 10, 24]} /><meshStandardMaterial color="#d8dde2" metalness={0.85} roughness={0.2} /></mesh>
        </Selectable>
        <Selectable region="center-support-bracket" selected={selectedRegion === "center-support-bracket"} onSelect={onSelectRegion}>
          <mesh position={[-0.78, 0.35, 0]}><boxGeometry args={[0.24, 0.08, 0.58]} /><meshStandardMaterial color="#7c8d9b" metalness={0.7} roughness={0.36} /></mesh>
          {[-0.25, 0.25].map((z) => <mesh key={z} position={[-0.78, 0.4, z]}><cylinderGeometry args={[0.035, 0.035, 0.1, 10]} /><meshStandardMaterial color="#b8c2cb" metalness={0.75} /></mesh>)}
        </Selectable>
        <Selectable region="propeller-shaft-rear" selected={selectedRegion === "propeller-shaft-rear" || selectedRegion === "propeller-shaft" || selectedRegion === "driveshaft"} onSelect={onSelectRegion}>
          <mesh position={[-1.14, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.105, 0.105, 0.68, 16]} /><meshStandardMaterial color="#9aa1aa" metalness={0.75} roughness={0.28} /></mesh>
        </Selectable>
        <Selectable region="differential-input-coupling" selected={selectedRegion === "differential-input-coupling"} onSelect={onSelectRegion}>
          <mesh position={[-1.56, 0.22, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.18, 0.065, 10, 22]} /><meshStandardMaterial color="#b16e43" roughness={0.55} /></mesh>
        </Selectable>
        <Selectable region="differential-input-flange" selected={selectedRegion === "differential-input-flange"} onSelect={onSelectRegion}>
          <mesh position={[-1.69, 0.22, 0]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[0.23, 0.23, 0.12, 18]} /><meshStandardMaterial color="#8d949c" metalness={0.78} /></mesh>
        </Selectable>
        <Selectable region="differential-housing" selected={selectedRegion === "differential-housing" || selectedRegion === "differential"} onSelect={onSelectRegion}>
          <mesh position={[-1.92, 0.22, 0]} castShadow><dodecahedronGeometry args={[0.48, 0]} /><meshStandardMaterial color="#626a75" metalness={0.72} roughness={0.38} /></mesh>
        </Selectable>
        <Selectable region="differential-rear-mounts" selected={selectedRegion === "differential-rear-mounts"} onSelect={onSelectRegion}>
          <mesh position={[-2.15, 0.42, 0]}><boxGeometry args={[0.35, 0.12, 0.68]} /><meshStandardMaterial color="#8b724f" metalness={0.58} /></mesh>
          {[-0.26, 0.26].map((z) => <mesh key={z} position={[-2.12, 0.34, z]}><cylinderGeometry args={[0.07, 0.07, 0.18, 12]} /><meshStandardMaterial color="#ad9060" metalness={0.62} /></mesh>)}
        </Selectable>
        <Selectable region="differential-output-left" selected={selectedRegion === "differential-output-left"} onSelect={onSelectRegion}>
          <mesh position={[-1.92, 0.22, 0.47]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.17, 0.17, 0.18, 16]} /><meshStandardMaterial color="#9aa5b0" metalness={0.78} /></mesh>
          <mesh position={[-1.92, 0.22, 0.47]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.18, 0.026, 8, 20]} /><meshStandardMaterial color="#d1d7dd" metalness={0.85} /></mesh>
        </Selectable>
        <Selectable region="differential-output-right" selected={selectedRegion === "differential-output-right"} onSelect={onSelectRegion}>
          <mesh position={[-1.92, 0.22, -0.47]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.17, 0.17, 0.18, 16]} /><meshStandardMaterial color="#9aa5b0" metalness={0.78} /></mesh>
          <mesh position={[-1.92, 0.22, -0.47]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.18, 0.026, 8, 20]} /><meshStandardMaterial color="#d1d7dd" metalness={0.85} /></mesh>
        </Selectable>
        <Selectable region="rear-axle-shaft-left" selected={selectedRegion === "rear-axle-shaft-left"} onSelect={onSelectRegion}>
          <mesh position={[-1.94, 0.18, 0.78]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.055, 0.62, 12]} /><meshStandardMaterial color="#8193a5" metalness={0.72} /></mesh>
        </Selectable>
        <Selectable region="rear-axle-shaft-right" selected={selectedRegion === "rear-axle-shaft-right"} onSelect={onSelectRegion}>
          <mesh position={[-1.94, 0.18, -0.78]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.055, 0.62, 12]} /><meshStandardMaterial color="#8193a5" metalness={0.72} /></mesh>
        </Selectable>
      </group>}

      {visibility.suspension && <group position={[0, -axleOffset, 0]}>
        <Selectable region="front-subframe" selected={selectedRegion === "front-subframe" || selectedRegion === "front-axle"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.72, 0.16, 1.58]} radius={0.06} smoothness={2} position={[2.0, 0.02, 0]}><meshStandardMaterial color="#536577" metalness={0.62} roughness={0.42} /></RoundedBox>
        </Selectable>
        <Selectable region="steering-rack" selected={selectedRegion === "steering-rack"} onSelect={onSelectRegion}>
          <mesh position={[2.15, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.065, 0.065, 1.55, 14]} /><meshStandardMaterial color="#a68a57" metalness={0.64} /></mesh>
        </Selectable>
        <Selectable region="steering-rack-housing" selected={selectedRegion === "steering-rack-housing"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.32, 0.25, 0.52]} radius={0.06} smoothness={2} position={[2.15, 0.26, 0]}><meshStandardMaterial color="#c1995d" metalness={0.66} roughness={0.3} /></RoundedBox>
        </Selectable>
        <Selectable region="steering-rack-mounts" selected={selectedRegion === "steering-rack-mounts"} onSelect={onSelectRegion}>
          {[0.36, -0.36].map((z) => <mesh key={z} position={[2.15, 0.13, z]}><cylinderGeometry args={[0.05, 0.05, 0.24, 10]} /><meshStandardMaterial color="#d0b17b" metalness={0.75} /></mesh>)}
        </Selectable>
        <Selectable region="steering-rack-bellows" selected={selectedRegion === "steering-rack-bellows"} onSelect={onSelectRegion}>
          {[0.62, -0.62].map((z) => <group key={z} position={[2.15, 0.26, z]}>{[-0.11, -0.055, 0, 0.055, 0.11].map((offset) => <mesh key={offset} position={[0, 0, offset]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.08, 0.018, 7, 14]} /><meshStandardMaterial color="#303b45" roughness={0.7} /></mesh>)}</group>)}
        </Selectable>
        {[{ region: "tie-rod-left", z: 0.86 }, { region: "tie-rod-right", z: -0.86 }].map(({ region, z }) => <Selectable key={region} region={region} selected={selectedRegion === region} onSelect={onSelectRegion}>
          <mesh position={[2.1, 0.22, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.028, 0.028, 0.48, 10]} /><meshStandardMaterial color="#c3a36b" metalness={0.7} /></mesh>
        </Selectable>)}
        {[{ region: "outer-tie-rod-left", z: 1.02 }, { region: "outer-tie-rod-right", z: -1.02 }].map(({ region, z }) => <Selectable key={region} region={region} selected={selectedRegion === region} onSelect={onSelectRegion}>
          <mesh position={[2.03, 0.2, z]}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color="#d1ad70" metalness={0.68} /></mesh>
        </Selectable>)}
        <Selectable region="steering-lower-shaft" selected={selectedRegion === "steering-lower-shaft" || selectedRegion === "steering-column-joints"} onSelect={onSelectRegion}>
          <mesh position={[1.48, 0.7, 0.1]} rotation={[0, 0, -0.72]}><cylinderGeometry args={[0.045, 0.045, 1.32, 12]} /><meshStandardMaterial color="#b7bdc5" metalness={0.78} /></mesh>
          <mesh position={[1.88, 0.33, 0.1]}><sphereGeometry args={[0.075, 12, 10]} /><meshStandardMaterial color="#d3b179" metalness={0.72} /></mesh>
        </Selectable>
        <Selectable region="front-strut-left" selected={selectedRegion === "front-strut-left" || selectedRegion === "front-suspension"} onSelect={onSelectRegion}>
          <mesh position={[2.0, 0.68, 0.82]}><cylinderGeometry args={[0.085, 0.11, 1.12, 14]} /><meshStandardMaterial color="#527ca0" metalness={0.5} roughness={0.38} /></mesh>
          <TechnicalSpring position={[2.0, 0.72, 0.82]} />
        </Selectable>
        <Selectable region="front-strut-right" selected={selectedRegion === "front-strut-right" || selectedRegion === "front-suspension"} onSelect={onSelectRegion}>
          <mesh position={[2.0, 0.68, -0.82]}><cylinderGeometry args={[0.085, 0.11, 1.12, 14]} /><meshStandardMaterial color="#527ca0" metalness={0.5} roughness={0.38} /></mesh>
          <TechnicalSpring position={[2.0, 0.72, -0.82]} />
        </Selectable>
        {[{ region: "front-steering-knuckle-left", z: 0.9 }, { region: "front-steering-knuckle-right", z: -0.9 }].map(({ region, z }) => <Selectable key={region} region={region} selected={selectedRegion === region} onSelect={onSelectRegion}>
          <group position={[2.0, 0.12, z]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.23, 0.23, 0.16, 16]} /><meshStandardMaterial color="#72869a" metalness={0.68} roughness={0.36} /></mesh>
            <mesh position={[0, 0.34, z > 0 ? -0.035 : 0.035]}><boxGeometry args={[0.16, 0.62, 0.13]} /><meshStandardMaterial color="#708397" metalness={0.66} roughness={0.38} /></mesh>
            <mesh position={[-0.2, -0.12, 0]} rotation={[0, 0, -0.55]}><boxGeometry args={[0.46, 0.12, 0.12]} /><meshStandardMaterial color="#687b8f" metalness={0.66} roughness={0.38} /></mesh>
          </group>
        </Selectable>)}
        <Selectable region="front-control-arms-left" selected={selectedRegion === "front-control-arms-left"} onSelect={onSelectRegion}>
          <mesh position={[2.04, 0.02, 0.62]} rotation={[0, -0.25, 0]}><boxGeometry args={[0.9, 0.09, 0.13]} /><meshStandardMaterial color="#7f91a4" metalness={0.62} /></mesh>
          <mesh position={[2.18, 0.04, 0.75]} rotation={[0, 0.48, 0]}><boxGeometry args={[0.78, 0.08, 0.11]} /><meshStandardMaterial color="#75879a" metalness={0.62} /></mesh>
        </Selectable>
        <Selectable region="front-control-arms-right" selected={selectedRegion === "front-control-arms-right"} onSelect={onSelectRegion}>
          <mesh position={[2.04, 0.02, -0.62]} rotation={[0, 0.25, 0]}><boxGeometry args={[0.9, 0.09, 0.13]} /><meshStandardMaterial color="#7f91a4" metalness={0.62} /></mesh>
          <mesh position={[2.18, 0.04, -0.75]} rotation={[0, -0.48, 0]}><boxGeometry args={[0.78, 0.08, 0.11]} /><meshStandardMaterial color="#75879a" metalness={0.62} /></mesh>
        </Selectable>
        <Selectable region="front-stabilizer" selected={selectedRegion === "front-stabilizer"} onSelect={onSelectRegion}>
          <mesh position={[2.35, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.82, 0.035, 8, 28, Math.PI]} /><meshStandardMaterial color="#c29255" metalness={0.7} roughness={0.35} /></mesh>
        </Selectable>
        {[{ region: "front-stabilizer-left", z: 0.84 }, { region: "front-stabilizer-right", z: -0.84 }].map(({ region, z }) => <Selectable key={region} region={region} selected={selectedRegion === region} onSelect={onSelectRegion}>
          <mesh position={[2.0, 0.35, z]}><cylinderGeometry args={[0.035, 0.035, 0.48, 10]} /><meshStandardMaterial color="#c29255" metalness={0.7} /></mesh>
        </Selectable>)}

        <Selectable region="rear-subframe" selected={selectedRegion === "rear-subframe" || selectedRegion === "rear-axle"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.82, 0.2, 1.62]} radius={0.07} smoothness={2} position={[-1.95, 0.02, 0]}><meshStandardMaterial color="#536577" metalness={0.62} roughness={0.42} /></RoundedBox>
        </Selectable>
        <Selectable region="rear-shocks" selected={selectedRegion === "rear-shocks" || selectedRegion === "rear-suspension"} onSelect={onSelectRegion}>
          {[0.82, -0.82].map((z) => <mesh key={z} position={[-2.1, 0.67, z]}><cylinderGeometry args={[0.075, 0.1, 1.05, 14]} /><meshStandardMaterial color="#527ca0" metalness={0.5} roughness={0.38} /></mesh>)}
        </Selectable>
        <Selectable region="rear-springs" selected={selectedRegion === "rear-springs" || selectedRegion === "rear-suspension"} onSelect={onSelectRegion}>
          <TechnicalSpring position={[-1.72, 0.48, 0.62]} scale={0.92} />
          <TechnicalSpring position={[-1.72, 0.48, -0.62]} scale={0.92} />
        </Selectable>
        <Selectable region="rear-control-arms" selected={selectedRegion === "rear-control-arms"} onSelect={onSelectRegion}>
          {[0.64, -0.64].map((z) => <group key={z}><mesh position={[-1.92, 0.02, z]} rotation={[0, z > 0 ? -0.24 : 0.24, 0]}><boxGeometry args={[1.0, 0.08, 0.12]} /><meshStandardMaterial color="#7f91a4" metalness={0.62} /></mesh><mesh position={[-1.72, 0.2, z]} rotation={[0, z > 0 ? 0.45 : -0.45, 0]}><boxGeometry args={[0.75, 0.07, 0.1]} /><meshStandardMaterial color="#75879a" metalness={0.62} /></mesh></group>)}
        </Selectable>
        {[{ region: "rear-wheel-carrier-left", z: 0.9 }, { region: "rear-wheel-carrier-right", z: -0.9 }].map(({ region, z }) => <Selectable key={region} region={region} selected={selectedRegion === region} onSelect={onSelectRegion}>
          <mesh position={[-1.95, 0.08, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.24, 0.24, 0.18, 14]} /><meshStandardMaterial color="#8a98a8" metalness={0.7} roughness={0.32} /></mesh>
        </Selectable>)}
        <Selectable region="rear-stabilizer" selected={selectedRegion === "rear-stabilizer"} onSelect={onSelectRegion}>
          <mesh position={[-2.16, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.82, 0.03, 8, 28, Math.PI]} /><meshStandardMaterial color="#c29255" metalness={0.7} roughness={0.35} /></mesh>
        </Selectable>
      </group>}

      <group position={[0, visibility.suspension ? -axleOffset : 0, 0]}>
        <Wheel x={2.0} z={1.15} region="front-left" axle="front" selected={selectedRegion} onSelect={onSelectRegion} showWheel={visibility.wheels} showBrakes={visibility.brakes} />
        <Wheel x={2.0} z={-1.15} region="front-right" axle="front" selected={selectedRegion} onSelect={onSelectRegion} showWheel={visibility.wheels} showBrakes={visibility.brakes} />
        <Wheel x={-1.95} z={1.15} region="rear-left" axle="rear" selected={selectedRegion} onSelect={onSelectRegion} showWheel={visibility.wheels} showBrakes={visibility.brakes} />
        <Wheel x={-1.95} z={-1.15} region="rear-right" axle="rear" selected={selectedRegion} onSelect={onSelectRegion} showWheel={visibility.wheels} showBrakes={visibility.brakes} />
        {visibility.brakes && <Selectable region="parking-brake-cables" selected={selectedRegion === "parking-brake-cables"} onSelect={onSelectRegion}>
          <mesh position={[-0.95, -0.02, 0.52]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 1.85, 8]} /><meshStandardMaterial color="#b7925d" /></mesh>
          <mesh position={[-0.95, -0.02, -0.52]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 1.85, 8]} /><meshStandardMaterial color="#b7925d" /></mesh>
        </Selectable>}
      </group>

      {visibility.exhaust && <group position={[0, -explode * 1.3, -explode * 0.6]}>
        <Selectable region="exhaust" selected={selectedRegion === "exhaust"} onSelect={onSelectRegion}>
          <mesh position={[-0.4, -0.12, -0.38]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.12, 5.2, 14]} /><meshStandardMaterial color="#7e6e5d" metalness={0.55} roughness={0.46} /></mesh>
          <RoundedBox args={[0.9, 0.3, 0.52]} radius={0.12} smoothness={2} position={[-2.55, -0.1, -0.38]}><meshStandardMaterial color="#7a7167" metalness={0.54} roughness={0.4} /></RoundedBox>
        </Selectable>
        <Selectable region="dpf-filter" selected={selectedRegion === "dpf-filter" || selectedRegion === "dpf-system"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.85, 0.35, 0.5]} radius={0.1} smoothness={2} position={[0.45, -0.1, -0.38]}><meshStandardMaterial color="#a18467" metalness={0.58} roughness={0.42} /></RoundedBox>
          <mesh position={[0.42, -0.32, -0.38]} rotation={[0, 0, -0.38]}><boxGeometry args={[0.08, 0.42, 0.12]} /><meshStandardMaterial color="#77695d" metalness={0.5} /></mesh>
        </Selectable>
        <Selectable region="turbo-outlet" selected={selectedRegion === "turbo-outlet"} onSelect={onSelectRegion}>
          <mesh position={[0.91, -0.1, -0.38]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.2, 0.035, 10, 26]} /><meshStandardMaterial color="#b8a083" metalness={0.72} roughness={0.32} /></mesh>
        </Selectable>
        <Selectable region="dpf-clamps" selected={selectedRegion === "dpf-clamps"} onSelect={onSelectRegion}>
          <mesh position={[-0.01, -0.1, -0.38]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.19, 0.03, 10, 24]} /><meshStandardMaterial color="#c0aa8e" metalness={0.75} roughness={0.3} /></mesh>
        </Selectable>
        <Selectable region="dpf-pressure-sensor" selected={selectedRegion === "dpf-pressure-sensor"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.2, 0.14, 0.18]} radius={0.025} smoothness={2} position={[0.68, 0.22, -0.42]}><meshStandardMaterial color="#55a1ad" emissive="#123d47" emissiveIntensity={0.8} /></RoundedBox>
        </Selectable>
        <Selectable region="dpf-pressure-lines" selected={selectedRegion === "dpf-pressure-lines"} onSelect={onSelectRegion}>
          <mesh position={[0.55, 0.08, -0.39]} rotation={[0, 0, -0.48]}><cylinderGeometry args={[0.018, 0.018, 0.38, 8]} /><meshStandardMaterial color="#b0a58c" /></mesh>
          <mesh position={[0.71, 0.06, -0.45]} rotation={[0, 0, 0.36]}><cylinderGeometry args={[0.018, 0.018, 0.34, 8]} /><meshStandardMaterial color="#807662" /></mesh>
        </Selectable>
        <Selectable region="exhaust-temperature-sensor" selected={selectedRegion === "exhaust-temperature-sensor"} onSelect={onSelectRegion}>
          <mesh position={[0.55, 0.06, -0.58]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.02, 0.24, 10]} /><meshStandardMaterial color="#d49a55" emissive="#5b2d0e" emissiveIntensity={0.7} /></mesh>
        </Selectable>
        <Selectable region="dpf-temperature-sensor-110" selected={selectedRegion === "dpf-temperature-sensor-110"} onSelect={onSelectRegion}>
          <mesh position={[0.38, 0.07, -0.18]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.02, 0.22, 10]} /><meshStandardMaterial color="#e2a14c" emissive="#66320c" emissiveIntensity={0.75} /></mesh>
        </Selectable>
        <Selectable region="dpf-sensor-heat-shield" selected={selectedRegion === "dpf-sensor-heat-shield"} onSelect={onSelectRegion}>
          <mesh position={[0.56, 0.2, -0.35]} rotation={[0.12, 0, 0]}><boxGeometry args={[0.48, 0.04, 0.34]} /><meshStandardMaterial color="#b5ad98" metalness={0.72} roughness={0.32} /></mesh>
        </Selectable>
        <Selectable region="dpf-mounting" selected={selectedRegion === "dpf-mounting"} onSelect={onSelectRegion}>
          <mesh position={[0.31, -0.34, -0.38]} rotation={[0, 0, -0.28]}><boxGeometry args={[0.12, 0.5, 0.16]} /><meshStandardMaterial color="#706b63" metalness={0.58} roughness={0.44} /></mesh>
          <mesh position={[0.1, -0.31, -0.38]} rotation={[0, 0, 0.62]}><boxGeometry args={[0.08, 0.42, 0.13]} /><meshStandardMaterial color="#80776b" metalness={0.58} /></mesh>
        </Selectable>
        <Selectable region="oxygen-sensor" selected={selectedRegion === "oxygen-sensor"} onSelect={onSelectRegion}>
          <mesh position={[0.24, 0.03, -0.58]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.024, 0.25, 10]} /><meshStandardMaterial color="#73a9c4" emissive="#173d50" emissiveIntensity={0.7} /></mesh>
        </Selectable>
      </group>}

      <Selectable region="fuel-tank" selected={selectedRegion === "fuel-tank"} onSelect={onSelectRegion}>
        <RoundedBox args={[1.25, 0.28, 1.5]} radius={0.12} smoothness={2} position={[-1.0, -0.1 - explode * 0.7, 0.25]}><meshStandardMaterial color="#3c4a55" metalness={0.28} roughness={0.6} /></RoundedBox>
      </Selectable>

      {visibility.interior && <group position={[0, bodyOffset + explode * 0.65, 0]}>
        <Selectable region="interior" selected={selectedRegion === "interior"} onSelect={onSelectRegion}>
          <mesh position={[-0.15, 1.15, 0.58]} rotation={[0, 0, -0.12]}><boxGeometry args={[0.65, 0.9, 0.12]} /><meshStandardMaterial color="#4d4039" /></mesh>
          <mesh position={[-0.15, 1.15, -0.58]} rotation={[0, 0, -0.12]}><boxGeometry args={[0.65, 0.9, 0.12]} /><meshStandardMaterial color="#4d4039" /></mesh>
        </Selectable>
        <Selectable region="dashboard" selected={selectedRegion === "dashboard"} onSelect={onSelectRegion}>
          <mesh position={[0.92, 1.28, 0]}><boxGeometry args={[0.44, 0.35, 1.56]} /><meshStandardMaterial color="#292a2e" /></mesh>
        </Selectable>
        <Selectable region="steering-column" selected={selectedRegion === "steering-column"} onSelect={onSelectRegion}>
          <mesh position={[0.74, 1.14, 0.2]} rotation={[0, 0, 0.62]}><cylinderGeometry args={[0.055, 0.055, 0.86, 12]} /><meshStandardMaterial color="#adb5bf" metalness={0.74} /></mesh>
          <mesh position={[0.48, 1.36, 0.2]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.22, 0.035, 10, 26]} /><meshStandardMaterial color="#313943" roughness={0.55} /></mesh>
        </Selectable>
        <Selectable region="hvac" selected={selectedRegion === "hvac"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.34, 0.46, 0.62]} radius={0.06} smoothness={2} position={[0.58, 1.04, 0]}><meshStandardMaterial color="#39788f" emissive="#123745" emissiveIntensity={0.7} /></RoundedBox>
        </Selectable>
        <Selectable region="hvac-evaporator" selected={selectedRegion === "hvac-evaporator"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.12, 0.38, 0.48]} radius={0.025} smoothness={2} position={[0.5, 1.02, -0.08]}><meshStandardMaterial color="#58a9bb" emissive="#174b56" emissiveIntensity={0.55} /></RoundedBox>
        </Selectable>
        <Selectable region="hvac-heater-core" selected={selectedRegion === "hvac-heater-core"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.1, 0.34, 0.42]} radius={0.025} smoothness={2} position={[0.42, 1.02, 0.12]}><meshStandardMaterial color="#c57a4d" emissive="#572715" emissiveIntensity={0.5} /></RoundedBox>
        </Selectable>
        <Selectable region="hvac-control" selected={selectedRegion === "hvac-control"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.08, 0.14, 0.4]} radius={0.02} smoothness={2} position={[0.78, 1.25, 0]}><meshStandardMaterial color="#67a0bf" emissive="#17394d" emissiveIntensity={0.65} /></RoundedBox>
        </Selectable>
        <Selectable region="blower-motor" selected={selectedRegion === "blower-motor"} onSelect={onSelectRegion}>
          <mesh position={[0.48, 0.88, -0.42]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.14, 0.14, 0.2, 16]} /><meshStandardMaterial color="#4e8796" emissive="#123844" /></mesh>
        </Selectable>
        <Selectable region="heated-seat-left" selected={selectedRegion === "heated-seat-left"} onSelect={onSelectRegion}><RoundedBox args={[0.58,0.08,0.42]} radius={0.03} smoothness={2} position={[-.15,.98,.58]}><meshStandardMaterial color="#d87945" emissive="#6b2810" emissiveIntensity={.75}/></RoundedBox></Selectable>
        <Selectable region="heated-seat-right" selected={selectedRegion === "heated-seat-right"} onSelect={onSelectRegion}><RoundedBox args={[0.58,0.08,0.42]} radius={0.03} smoothness={2} position={[-.15,.98,-.58]}><meshStandardMaterial color="#d87945" emissive="#6b2810" emissiveIntensity={.75}/></RoundedBox></Selectable>
        <Selectable region="hvac-flap-motors" selected={selectedRegion === "hvac-flap-motors"} onSelect={onSelectRegion}><mesh position={[.48,1.06,.34]}><boxGeometry args={[.12,.12,.12]}/><meshStandardMaterial color="#58b9cf" emissive="#175263"/></mesh></Selectable>
        <Selectable region="hvac-solar-sensor" selected={selectedRegion === "hvac-solar-sensor"} onSelect={onSelectRegion}><mesh position={[.45,1.47,.08]}><sphereGeometry args={[.045,12,8]}/><meshStandardMaterial color="#e8c56f" emissive="#6f4c0d"/></mesh></Selectable>
        <Selectable region="hvac-condensation-sensor" selected={selectedRegion === "hvac-condensation-sensor"} onSelect={onSelectRegion}><mesh position={[.36,1.61,0]}><boxGeometry args={[.08,.09,.14]}/><meshStandardMaterial color="#79bdd0" emissive="#1a4a59"/></mesh></Selectable>
        <Selectable region="audio" selected={selectedRegion === "audio"} onSelect={onSelectRegion}>
          <mesh position={[0.67, 1.38, 0]}><boxGeometry args={[0.14, 0.17, 0.5]} /><meshStandardMaterial color="#617eb2" emissive="#1d3562" emissiveIntensity={0.8} /></mesh>
          <mesh position={[-0.25, 1.1, 0.93]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.04, 18]} /><meshStandardMaterial color="#253e63" /></mesh>
          <mesh position={[-0.25, 1.1, -0.93]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.04, 18]} /><meshStandardMaterial color="#253e63" /></mesh>
        </Selectable>
        <Selectable region="professional-radio" selected={selectedRegion === "professional-radio"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.13, 0.16, 0.42]} radius={0.025} smoothness={2} position={[0.69, 1.39, 0]}><meshStandardMaterial color="#6d91c2" emissive="#203f6d" emissiveIntensity={0.75} /></RoundedBox>
        </Selectable>
      </group>}

      {visibility.doors && <group position={[0, bodyOffset + explode * 1.05, 0]}>
        <Selectable region="door-internals" selected={selectedRegion === "door-internals"} onSelect={onSelectRegion}>
          {[.72,.98].map((y) => <group key={y}><mesh position={[.82,y,1.06]}><cylinderGeometry args={[.035,.035,.22,10]}/><meshStandardMaterial color="#d3a565" metalness={.7}/></mesh><mesh position={[.82,y,-1.06]}><cylinderGeometry args={[.035,.035,.22,10]}/><meshStandardMaterial color="#d3a565" metalness={.7}/></mesh></group>)}
        </Selectable>
        <Selectable region="door-internals-left" selected={selectedRegion === "door-internals-left"} onSelect={onSelectRegion}>
          <mesh position={[-1.05,1.12,1.08]} rotation={[0,0,.18]}><boxGeometry args={[1.02,.055,.055]}/><meshStandardMaterial color="#68a8c8" metalness={.45}/></mesh>
          <mesh position={[-1.05,.82,1.08]} rotation={[0,0,-.18]}><boxGeometry args={[1.02,.055,.055]}/><meshStandardMaterial color="#68a8c8" metalness={.45}/></mesh>
          <mesh position={[-1.02,.94,1.1]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.12,.12,.1,16]}/><meshStandardMaterial color="#6882a8" emissive="#1f385d"/></mesh>
        </Selectable>
        <Selectable region="door-internals-right" selected={selectedRegion === "door-internals-right"} onSelect={onSelectRegion}>
          <mesh position={[-1.05,1.12,-1.08]} rotation={[0,0,.18]}><boxGeometry args={[1.02,.055,.055]}/><meshStandardMaterial color="#68a8c8" metalness={.45}/></mesh>
          <mesh position={[-1.05,.82,-1.08]} rotation={[0,0,-.18]}><boxGeometry args={[1.02,.055,.055]}/><meshStandardMaterial color="#68a8c8" metalness={.45}/></mesh>
          <mesh position={[-1.02,.94,-1.1]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.12,.12,.1,16]}/><meshStandardMaterial color="#6882a8" emissive="#1f385d"/></mesh>
        </Selectable>
        <Selectable region="tailgate-internals" selected={selectedRegion === "tailgate-internals"} onSelect={onSelectRegion}>
          <mesh position={[-2.8,1.22,.2]}><boxGeometry args={[.12,.13,.28]}/><meshStandardMaterial color="#6fb1c7" emissive="#184959"/></mesh>
          <mesh position={[-2.82,.78,0]}><boxGeometry args={[.13,.14,.3]}/><meshStandardMaterial color="#b28e63" metalness={.62}/></mesh>
          <mesh position={[-2.74,1.02,-.25]} rotation={[0,0,.8]}><cylinderGeometry args={[.018,.018,.58,8]}/><meshStandardMaterial color="#d6b06b"/></mesh>
        </Selectable>
      </group>}

      {visibility.roof && <group position={[0, bodyOffset + explode * 1.45, 0]}>
        <Selectable region="roof-mechanical" selected={selectedRegion === "roof-mechanical"} onSelect={onSelectRegion}>
          <RoundedBox args={[1.75,.055,1.36]} radius={.05} smoothness={2} position={[.05,2.08,0]}><meshPhysicalMaterial color="#52738d" transparent opacity={.58} transmission={.25}/></RoundedBox>
          <mesh position={[-1.28,2.11,0]}><torusGeometry args={[.58,.025,8,28]}/><meshStandardMaterial color="#69a89f"/></mesh>
          <mesh position={[.98,2.13,0]} rotation={[Math.PI/2,0,0]}><boxGeometry args={[.05,.1,1.28]}/><meshStandardMaterial color="#d6a968"/></mesh>
          <mesh position={[-.55,2.16,0]}><boxGeometry args={[3.05,.035,1.55]}/><meshStandardMaterial color="#60809a" wireframe/></mesh>
        </Selectable>
        <Selectable region="roof-drainage" selected={selectedRegion === "roof-drainage"} onSelect={onSelectRegion}>
          <mesh position={[-1.55,1.93,.77]} rotation={[0,0,-.42]}><cylinderGeometry args={[.022,.022,1.45,8]}/><meshStandardMaterial color="#4bb7aa"/></mesh>
          <mesh position={[-1.55,1.93,-.77]} rotation={[0,0,-.42]}><cylinderGeometry args={[.022,.022,1.45,8]}/><meshStandardMaterial color="#4bb7aa"/></mesh>
          <mesh position={[-2.23,1.62,.82]}><sphereGeometry args={[.06,12,8]}/><meshStandardMaterial color="#62d0bd" emissive="#174f47"/></mesh>
          <mesh position={[-2.23,1.62,-.82]}><sphereGeometry args={[.06,12,8]}/><meshStandardMaterial color="#62d0bd" emissive="#174f47"/></mesh>
        </Selectable>
      </group>}

      {visibility.electrical && <group position={[0, electricalOffset, explode * 1.3]}>
        <Selectable region="front-level-sensor" selected={selectedRegion === "front-level-sensor"} onSelect={onSelectRegion}><mesh position={[1.65,.22,-.78]}><boxGeometry args={[.12,.16,.12]}/><meshStandardMaterial color="#79b7df" emissive="#1e5274"/></mesh></Selectable>
        <Selectable region="rear-level-sensor" selected={selectedRegion === "rear-level-sensor"} onSelect={onSelectRegion}><mesh position={[-1.65,.22,.78]}><boxGeometry args={[.12,.16,.12]}/><meshStandardMaterial color="#79b7df" emissive="#1e5274"/></mesh></Selectable>
        <Selectable region="mirror-left-electrical" selected={selectedRegion === "mirror-left-electrical"} onSelect={onSelectRegion}><RoundedBox args={[.28,.18,.18]} radius={.05} smoothness={2} position={[.35,1.25,.96]}><meshStandardMaterial color="#769dc9" emissive="#244b73"/></RoundedBox></Selectable>
        <Selectable region="mirror-right-electrical" selected={selectedRegion === "mirror-right-electrical"} onSelect={onSelectRegion}><RoundedBox args={[.28,.18,.18]} radius={.05} smoothness={2} position={[.35,1.25,-.96]}><meshStandardMaterial color="#769dc9" emissive="#244b73"/></RoundedBox></Selectable>
        <Selectable region="panorama-roof-motor" selected={selectedRegion === "panorama-roof-motor"} onSelect={onSelectRegion}><mesh position={[-.2,1.72,0]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.12,.12,.12,16]}/><meshStandardMaterial color="#8268b8" emissive="#35205e"/></mesh></Selectable>
        <Selectable region="panorama-roof-switch" selected={selectedRegion === "panorama-roof-switch"} onSelect={onSelectRegion}><mesh position={[.15,1.55,0]}><boxGeometry args={[.12,.06,.18]}/><meshStandardMaterial color="#9a83c7" emissive="#3b2864"/></mesh></Selectable>
        <Selectable region="hvac-auc-sensor" selected={selectedRegion === "hvac-auc-sensor"} onSelect={onSelectRegion}><mesh position={[2,1.15,.3]}><boxGeometry args={[.1,.12,.1]}/><meshStandardMaterial color="#52b9a4" emissive="#164c42"/></mesh></Selectable>
        <Selectable region="hvac-microfilter-housing" selected={selectedRegion === "hvac-microfilter-housing"} onSelect={onSelectRegion}><RoundedBox args={[.72,.16,1.12]} radius={.04} smoothness={2} position={[1.6,1.42,0]}><meshStandardMaterial color="#526779" transparent opacity={.78}/></RoundedBox></Selectable>
        <Selectable region="exterior-electrical" selected={selectedRegion === "exterior-electrical"} onSelect={onSelectRegion}>
          <mesh position={[-1.1, 0.55, 0]}><boxGeometry args={[1.6, 0.08, 0.08]} /><meshStandardMaterial color="#e5b843" emissive="#5d3e08" /></mesh>
        </Selectable>
        <Selectable region="battery" selected={selectedRegion === "battery"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.7, 0.36, 0.42]} radius={0.05} smoothness={2} position={[-2.2, 0.36, -0.58]}><meshStandardMaterial color="#3c4654" metalness={0.2} roughness={0.6} /></RoundedBox>
          <mesh position={[-2.05, 0.58, -0.7]}><boxGeometry args={[0.12, 0.05, 0.12]} /><meshStandardMaterial color="#c94f45" emissive="#401511" /></mesh>
        </Selectable>
        <Selectable region="rear-power-distribution" selected={selectedRegion === "rear-power-distribution"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.34, 0.12, 0.28]} radius={0.025} smoothness={2} position={[-2.38, 0.58, -0.55]}><meshStandardMaterial color="#c25a47" emissive="#511c16" emissiveIntensity={0.65} /></RoundedBox>
        </Selectable>
        <Selectable region="cas-module" selected={selectedRegion === "cas-module" || selectedRegion === "frm-jbe-cas"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.23, 0.15, 0.24]} radius={0.025} smoothness={2} position={[0.42, 0.8, 0.48]}><meshStandardMaterial color="#9b6db5" emissive="#351847" emissiveIntensity={0.6} /></RoundedBox>
        </Selectable>
        <Selectable region="jbe-module" selected={selectedRegion === "jbe-module" || selectedRegion === "frm-jbe-cas"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.28, 0.18, 0.32]} radius={0.025} smoothness={2} position={[0.45, 0.7, -0.52]}><meshStandardMaterial color="#7865a8" emissive="#251945" emissiveIntensity={0.6} /></RoundedBox>
        </Selectable>
        <Selectable region="footwell-module" selected={selectedRegion === "footwell-module" || selectedRegion === "frm-jbe-cas"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.22, 0.15, 0.28]} radius={0.025} smoothness={2} position={[0.34, 0.61, 0.68]}><meshStandardMaterial color="#a274b9" emissive="#391c4b" emissiveIntensity={0.6} /></RoundedBox>
        </Selectable>
        <Selectable region="xenon-modules" selected={selectedRegion === "xenon-modules"} onSelect={onSelectRegion}>
          <mesh position={[2.83, 0.72, 0.65]}><boxGeometry args={[0.18, 0.13, 0.35]} /><meshStandardMaterial color="#7398c7" emissive="#1e3f67" /></mesh>
          <mesh position={[2.83, 0.72, -0.65]}><boxGeometry args={[0.18, 0.13, 0.35]} /><meshStandardMaterial color="#7398c7" emissive="#1e3f67" /></mesh>
        </Selectable>
        <Selectable region="pdc-module" selected={selectedRegion === "pdc-module"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.34, 0.16, 0.28]} radius={0.03} smoothness={2} position={[-2.4, 0.52, 0.62]}><meshStandardMaterial color="#5e8c72" emissive="#173a26" /></RoundedBox>
        </Selectable>
        <Selectable region="hifi-amplifier" selected={selectedRegion === "hifi-amplifier"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.38, 0.14, 0.3]} radius={0.025} smoothness={2} position={[-2.32, 0.64, 0.88]}><meshStandardMaterial color="#4d75a8" emissive="#142c4e" emissiveIntensity={0.65} /></RoundedBox>
        </Selectable>
        <Selectable region="cd-changer" selected={selectedRegion === "cd-changer"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.42, 0.18, 0.32]} radius={0.025} smoothness={2} position={[-2.18, 0.85, 0.7]}><meshStandardMaterial color="#657c9b" emissive="#1d3049" emissiveIntensity={0.55} /></RoundedBox>
        </Selectable>
        <Selectable region="hvac-condenser" selected={selectedRegion === "hvac-condenser"} onSelect={onSelectRegion}>
          <mesh position={[2.75, 0.7, 0]}><boxGeometry args={[0.08, 1.18, 1.38]} /><meshStandardMaterial color="#58a1aa" wireframe /></mesh>
        </Selectable>
        <Selectable region="hvac-lines" selected={selectedRegion === "hvac-lines"} onSelect={onSelectRegion}>
          <mesh position={[1.75, 0.7, 0.35]} rotation={[0, 0, 1.05]}><cylinderGeometry args={[0.025, 0.025, 1.9, 10]} /><meshStandardMaterial color="#70b4c1" metalness={0.55} /></mesh>
          <mesh position={[1.45, 0.82, -0.3]} rotation={[0, 0, 0.85]}><cylinderGeometry args={[0.035, 0.035, 1.45, 10]} /><meshStandardMaterial color="#5594a7" metalness={0.55} /></mesh>
        </Selectable>
        <Selectable region="hvac-pressure-sensor" selected={selectedRegion === "hvac-pressure-sensor"} onSelect={onSelectRegion}>
          <mesh position={[1.95, 0.72, 0.42]}><cylinderGeometry args={[0.05, 0.04, 0.13, 10]} /><meshStandardMaterial color="#5bc6d8" emissive="#174a54" /></mesh>
        </Selectable>
      </group>}

      {maintenanceMode && <group>
        {[
          ["thermostat-housing",[2.12,1.18,.22]], ["front-brakes",[2,.55,.95]], ["rear-wheel-bearing-left",[-1.95,.5,1.03]], ["front-strut-left",[2,1.25,.84]], ["engine-ground-cable",[.2,.42,-.58]],
        ].map(([region,position]) => <Selectable key={String(region)} region={String(region)} selected={selectedRegion===region} onSelect={onSelectRegion}><mesh position={position as [number,number,number]}><sphereGeometry args={[.105,16,12]}/><meshStandardMaterial color="#4fd08b" emissive="#147447" emissiveIntensity={1.4}/></mesh></Selectable>)}
        {[
          ["dpf-pressure-sensor",[.55,.35,-.45]], ["water-pump",[1.9,.68,.14]], ["front-control-arms-left",[2,.26,.72]], ["differential-housing",[-1.95,.35,0]], ["battery",[-2.2,.72,-.58]],
        ].map(([region,position]) => <Selectable key={String(region)} region={String(region)} selected={selectedRegion===region} onSelect={onSelectRegion}><mesh position={position as [number,number,number]}><sphereGeometry args={[.105,16,12]}/><meshStandardMaterial color="#f1b84b" emissive="#8a5b08" emissiveIntensity={1.5}/></mesh></Selectable>)}
        {[
          ["starter",[.62,.4,-.38]], ["turbo-actuator",[1.08,1.18,-.64]], ["pdc-module",[-2.4,.78,.62]], ["ac-compressor",[1.35,.58,.55]], ["door-internals-left",[-1.05,1.35,1.08]], ["panorama-roof",[-.55,2.36,0]], ["exhaust",[-.4,.08,-.38]],
        ].map(([region,position]) => <Selectable key={String(region)} region={String(region)} selected={selectedRegion===region} onSelect={onSelectRegion}><mesh position={position as [number,number,number]}><sphereGeometry args={[.115,16,12]}/><meshStandardMaterial color="#ef5d5d" emissive="#8b1717" emissiveIntensity={1.65}/></mesh></Selectable>)}
      </group>}

      <Selectable region="underbody" selected={selectedRegion === "underbody"} onSelect={onSelectRegion}>
        <mesh position={[0, -0.18 - explode * 0.25, 0]}><boxGeometry args={[5.5, 0.08, 1.72]} /><meshStandardMaterial color="#25303b" transparent opacity={0.58} /></mesh>
      </Selectable>
    </group>
  );
}

export default function Vehicle3D(props: Props) {
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
  const presentationMode = props.visibility.body && !props.visibility.transparentBody && props.visibility.wheels && !props.visibility.engine && !props.visibility.drivetrain && !props.visibility.suspension && !props.visibility.brakes && !props.visibility.exhaust && !props.visibility.electrical && !props.visibility.interior && !props.visibility.doors && !props.visibility.roof && props.explode === 0;
  const studioMode = presentationMode && props.lightingMode === "studio";

  useEffect(() => {
    const canvas = document.createElement("canvas");
    const timer = window.setTimeout(() => setWebglSupported(Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"))), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (webglSupported === null) {
    return <div className="vehicle-canvas vehicle-canvas-loading">Loading the interactive vehicle…</div>;
  }

  if (!webglSupported) {
    const selected = (id: string) => props.selectedRegion === id ? "model-fallback-selected" : "";
    return (
      <div className="vehicle-canvas model-fallback" aria-label="Interactive technical vehicle fallback">
        <svg viewBox="0 0 900 440" role="img" aria-label="Selectable BMW E91 Touring technical side view">
          <defs><linearGradient id="fallback-body" x1="0" x2="1"><stop stopColor="#253b5a"/><stop offset="1" stopColor="#4d6382"/></linearGradient></defs>
          <path className={selected("left-side-body")} onClick={() => props.onSelectRegion("left-side-body")} d="M115 287 L150 213 L297 194 L368 126 L628 127 L730 196 L805 222 L829 287 Z" fill="url(#fallback-body)" stroke="#89a8d2" strokeWidth="4"/>
          <path className={selected("interior")} onClick={() => props.onSelectRegion("interior")} d="M323 194 L388 143 L613 143 L699 198 Z" fill="#101a27" stroke="#56708f" strokeWidth="3"/>
          <path className={selected("panorama-roof")} onClick={() => props.onSelectRegion("panorama-roof")} d="M403 143 L586 143 L617 168 L374 168 Z" fill="#07111d" stroke="#7f9abb" strokeWidth="3"/>
          <path className={selected("tailgate")} onClick={() => props.onSelectRegion("tailgate")} d="M701 199 L735 207 L761 284 L713 284 Z" fill="#344b6b" stroke="#ff925f" strokeWidth="3"/>
          <g className={selected("engine-bay")} onClick={() => props.onSelectRegion("engine-bay")}><rect x="188" y="226" width="142" height="74" rx="12" fill="#8b949f" stroke="#ff925f" strokeWidth="3"/><text x="259" y="270" textAnchor="middle">M47N2</text></g>
          <g className={selected("radiator")} onClick={() => props.onSelectRegion("radiator")}><rect x="179" y="226" width="12" height="73" rx="4" fill="#5e8da4" stroke="#9fc6d5" strokeWidth="2"/></g>
          <g className={selected("thermostat-housing")} onClick={() => props.onSelectRegion("thermostat-housing")}><circle cx="292" cy="259" r="11" fill="#72abc0" stroke="#d3f2ff" strokeWidth="2"/></g>
          <g className={selected("water-pump")} onClick={() => props.onSelectRegion("water-pump")}><circle cx="274" cy="284" r="12" fill="#77848f" stroke="#d0d7de" strokeWidth="2"/></g>
          <g className={selected("expansion-tank")} onClick={() => props.onSelectRegion("expansion-tank")}><rect x="307" y="232" width="18" height="27" rx="5" fill="#b7c6c4" stroke="#efffff" strokeWidth="2"/></g>
          <g className={selected("exhaust-manifold")} onClick={() => props.onSelectRegion("exhaust-manifold")}><rect x="210" y="247" width="12" height="49" rx="5" fill="#9a6f4c" stroke="#f0b982" strokeWidth="2"/></g>
          <g className={selected("turbocharger")} onClick={() => props.onSelectRegion("turbocharger")}><circle cx="226" cy="283" r="13" fill="#927d67" stroke="#e1c19d" strokeWidth="3"/></g>
          <g className={selected("turbo-actuator")} onClick={() => props.onSelectRegion("turbo-actuator")}><circle cx="239" cy="270" r="7" fill="#647486" stroke="#b9d0e3" strokeWidth="2"/></g>
          <g className={selected("turbo-mount")} onClick={() => props.onSelectRegion("turbo-mount")}><path d="M230 295 L238 315" stroke="#7c858d" strokeWidth="7" strokeLinecap="round"/></g>
          <g className={selected("turbo-heat-shield")} onClick={() => props.onSelectRegion("turbo-heat-shield")}><path d="M198 265 Q218 242 244 250" fill="none" stroke="#c4b99e" strokeWidth="7"/></g>
          <g className={selected("egr-cooler")} onClick={() => props.onSelectRegion("egr-cooler")}><rect x="223" y="232" width="44" height="12" rx="5" fill="#9b8068" stroke="#e6c09f" strokeWidth="2"/></g>
          <g className={selected("egr-valve")} onClick={() => props.onSelectRegion("egr-valve")}><circle cx="278" cy="238" r="11" fill="#a18870" stroke="#f3c69b" strokeWidth="2"/></g>
          <g className={selected("vacuum-components")} onClick={() => props.onSelectRegion("vacuum-components")}><rect x="285" y="224" width="25" height="13" rx="4" fill="#537d95" stroke="#b9e1ef" strokeWidth="2"/></g>
          <g className={selected("egr-vacuum-control")} onClick={() => props.onSelectRegion("egr-vacuum-control")}><rect x="253" y="213" width="25" height="14" rx="4" fill="#477f98" stroke="#b9e1ef" strokeWidth="2"/><path d="M278 220 C290 212 300 213 309 225" fill="none" stroke="#4e77a4" strokeWidth="3"/></g>
          <g className={selected("headlights")} onClick={() => props.onSelectRegion("headlights")}><rect x="132" y="232" width="42" height="25" rx="8" fill="#dcecff" stroke="#77a8e8" strokeWidth="3"/></g>
          <g className={selected("pdc")} onClick={() => props.onSelectRegion("pdc")}><circle cx="145" cy="278" r="7" fill="#87a1bf"/><circle cx="795" cy="278" r="7" fill="#87a1bf"/></g>
          <g className={selected("front-left")} onClick={() => props.onSelectRegion("front-left")}><circle cx="254" cy="294" r="67" fill="#111722" stroke="#73839a" strokeWidth="10"/><circle cx="254" cy="294" r="34" fill="#9ba7b5"/></g>
          <circle className={selected("front-steering-knuckle-left")} onClick={() => props.onSelectRegion("front-steering-knuckle-left")} cx="254" cy="294" r="27" fill="#71869b" stroke="#d2dbe5" strokeWidth="4"/>
          <g className={selected("rear-left")} onClick={() => props.onSelectRegion("rear-left")}><circle cx="678" cy="294" r="67" fill="#111722" stroke="#73839a" strokeWidth="10"/><circle cx="678" cy="294" r="34" fill="#9ba7b5"/></g>
          <g className={selected("front-strut-left")} onClick={() => props.onSelectRegion("front-strut-left")}><path d="M254 219 V282" stroke="#5f9dcc" strokeWidth="13" strokeLinecap="round"/><path d="M237 228 q17 12 34 0 q-17 12 -34 24 q17 12 34 0 q-17 12 -34 24" fill="none" stroke="#e18a50" strokeWidth="5"/></g>
          <g className={selected("front-control-arms-left")} onClick={() => props.onSelectRegion("front-control-arms-left")}><path d="M254 309 L315 325 M254 309 L211 332" fill="none" stroke="#9aaaba" strokeWidth="9" strokeLinecap="round"/></g>
          <path className={selected("front-stabilizer")} onClick={() => props.onSelectRegion("front-stabilizer")} d="M211 336 Q254 355 313 329" fill="none" stroke="#d09c5c" strokeWidth="7"/>
          <g className={selected("rear-shocks")} onClick={() => props.onSelectRegion("rear-shocks")}><path d="M691 222 L678 292" stroke="#5f9dcc" strokeWidth="12" strokeLinecap="round"/></g>
          <g className={selected("rear-springs")} onClick={() => props.onSelectRegion("rear-springs")}><path d="M650 232 q25 8 0 17 q25 8 0 17 q25 8 0 17" fill="none" stroke="#e18a50" strokeWidth="6"/></g>
          <g className={selected("rear-control-arms")} onClick={() => props.onSelectRegion("rear-control-arms")}><path d="M678 310 L619 330 M678 310 L724 334" fill="none" stroke="#9aaaba" strokeWidth="9" strokeLinecap="round"/></g>
          <circle className={selected("rear-wheel-carrier-left")} onClick={() => props.onSelectRegion("rear-wheel-carrier-left")} cx="678" cy="294" r="24" fill="#74879b" stroke="#ced8e3" strokeWidth="4"/>
          <path className={selected("rear-stabilizer")} onClick={() => props.onSelectRegion("rear-stabilizer")} d="M622 337 Q678 356 733 332" fill="none" stroke="#d09c5c" strokeWidth="7"/>
          <g className={selected("gearbox-flex-disc")} onClick={() => props.onSelectRegion("gearbox-flex-disc")}><circle cx="345" cy="323" r="17" fill="none" stroke="#c37a4b" strokeWidth="7"/></g>
          <path className={selected("propeller-shaft-front")} onClick={() => props.onSelectRegion("propeller-shaft-front")} d="M362 323 L472 323" stroke="#f1b45b" strokeWidth="13" strokeLinecap="round"/>
          <g className={selected("center-support-bearing")} onClick={() => props.onSelectRegion("center-support-bearing")}><circle cx="482" cy="323" r="19" fill="none" stroke="#d8e0e8" strokeWidth="7"/><path d="M458 299 H506" stroke="#8193a5" strokeWidth="7"/></g>
          <path className={selected("propeller-shaft-rear")} onClick={() => props.onSelectRegion("propeller-shaft-rear")} d="M501 323 L597 323" stroke="#f1b45b" strokeWidth="13" strokeLinecap="round"/>
          <g className={selected("differential-input-coupling")} onClick={() => props.onSelectRegion("differential-input-coupling")}><circle cx="607" cy="323" r="17" fill="none" stroke="#c37a4b" strokeWidth="7"/></g>
          <circle className={selected("differential-housing")} onClick={() => props.onSelectRegion("differential-housing")} cx="632" cy="323" r="27" fill="#d1844e"/>
          <path className={selected("differential-output-left")} onClick={() => props.onSelectRegion("differential-output-left")} d="M632 323 L632 284" stroke="#c4d0db" strokeWidth="10"/>
          <path className={selected("differential-output-right")} onClick={() => props.onSelectRegion("differential-output-right")} d="M632 323 L632 363" stroke="#c4d0db" strokeWidth="10"/>
          <path className={selected("exhaust")} onClick={() => props.onSelectRegion("exhaust")} d="M196 355 C350 377 573 367 769 348" fill="none" stroke="#a68a70" strokeWidth="12"/>
          <g className={selected("dpf-filter")} onClick={() => props.onSelectRegion("dpf-filter")}><rect x="337" y="344" width="94" height="32" rx="13" fill="#a18467" stroke="#e0bb92" strokeWidth="3"/><text x="384" y="365" textAnchor="middle" fontSize="13">S200 DPF</text></g>
          <g className={selected("turbo-outlet")} onClick={() => props.onSelectRegion("turbo-outlet")}><circle cx="332" cy="360" r="12" fill="none" stroke="#e3c5a0" strokeWidth="5"/></g>
          <g className={selected("dpf-pressure-sensor")} onClick={() => props.onSelectRegion("dpf-pressure-sensor")}><rect x="385" y="318" width="28" height="18" rx="4" fill="#55a1ad" stroke="#b8edf2" strokeWidth="2"/></g>
          <g className={selected("dpf-pressure-lines")} onClick={() => props.onSelectRegion("dpf-pressure-lines")}><path d="M365 344 C370 330 385 328 385 328 M402 344 L402 336" fill="none" stroke="#d2c6a6" strokeWidth="4"/></g>
          <g className={selected("exhaust-temperature-sensor")} onClick={() => props.onSelectRegion("exhaust-temperature-sensor")}><circle cx="365" cy="345" r="7" fill="#d49a55" stroke="#ffd09a" strokeWidth="2"/></g>
          <g className={selected("dpf-temperature-sensor-110")} onClick={() => props.onSelectRegion("dpf-temperature-sensor-110")}><circle cx="384" cy="345" r="7" fill="#e2a14c" stroke="#ffe0a5" strokeWidth="2"/></g>
          <g className={selected("dpf-sensor-heat-shield")} onClick={() => props.onSelectRegion("dpf-sensor-heat-shield")}><path d="M350 335 H421" stroke="#b8ae95" strokeWidth="6" strokeLinecap="round"/></g>
          <g className={selected("dpf-mounting")} onClick={() => props.onSelectRegion("dpf-mounting")}><path d="M372 376 L387 394 L405 375" fill="none" stroke="#80776b" strokeWidth="7" strokeLinecap="round"/></g>
          <g className={selected("oxygen-sensor")} onClick={() => props.onSelectRegion("oxygen-sensor")}><circle cx="408" cy="345" r="7" fill="#73a9c4" stroke="#c9edff" strokeWidth="2"/></g>
          <text x="450" y="405" textAnchor="middle">WebGL is unavailable here — use the selectable technical fallback</text>
        </svg>
        <div className="model-legal-note">The full rotatable Three.js model loads automatically on WebGL-capable devices</div>
      </div>
    );
  }

  return (
    <div className="vehicle-canvas" aria-label="Interactive reference-proportioned BMW E91 Touring technical model">
      <Canvas shadows dpr={[1, 1.8]} camera={{ position: [7.2, 4.4, 8.5], fov: 40 }} gl={{ antialias: true, powerPreference: "high-performance" }} onCreated={({gl})=>{gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.12;gl.outputColorSpace=THREE.SRGBColorSpace;}}>
        <color attach="background" args={[studioMode ? "#edf0f3" : presentationMode ? "#b9c4cf" : "#090d14"]} />
        <fog attach="fog" args={[studioMode ? "#edf0f3" : presentationMode ? "#b9c4cf" : "#090d14", 12, 24]} />
        <hemisphereLight args={[studioMode ? "#ffffff" : presentationMode ? "#eaf4ff" : "#6d88aa", studioMode ? "#a8adb2" : presentationMode ? "#5d6268" : "#141820", studioMode ? 1.9 : presentationMode ? 1.55 : .68]} />
        <ambientLight intensity={studioMode ? .55 : presentationMode ? .42 : .58} />
        <directionalLight position={[5, 9, 6]} intensity={studioMode ? 4.15 : presentationMode ? 3.4 : 2.7} color={studioMode ? "#ffffff" : presentationMode ? "#fff8eb" : "#ffffff"} castShadow shadow-mapSize={[1536, 1536]} shadow-bias={-.0004} />
        <directionalLight position={[-5, 4, -4]} intensity={studioMode ? 2.25 : presentationMode ? 1.75 : 1.3} color={studioMode ? "#f5f8ff" : presentationMode ? "#c7dcff" : "#6c8dff"} />
        <directionalLight position={[-3, 2, 7]} intensity={studioMode ? 1.7 : presentationMode ? 1.1 : .45} color="#ffffff" />
        {studioMode && <>
          <rectAreaLight position={[1.8,5.5,5.8]} rotation={[-.62,.25,0]} width={5.8} height={2.8} intensity={7.5} color="#ffffff" />
          <rectAreaLight position={[-3.8,3.4,-4.8]} rotation={[-.35,-2.25,0]} width={4.4} height={2.4} intensity={5.2} color="#f4f7fb" />
        </>}
        <Suspense fallback={null}>
          <TechnicalWagon selectedRegion={props.selectedRegion} onSelectRegion={props.onSelectRegion} visibility={props.visibility} explode={props.explode} maintenanceMode={props.maintenanceMode} />
        </Suspense>
        {presentationMode && <mesh position={[0,-.405,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[28,28]}/><meshStandardMaterial color={studioMode ? "#dadddf" : "#7b8188"} roughness={studioMode ? .72 : .88} metalness={.04}/></mesh>}
        <ContactShadows position={[0, -0.398, 0]} opacity={studioMode ? .42 : presentationMode ? .58 : .48} scale={11} blur={studioMode ? 3.2 : presentationMode ? 2.7 : 2.3} far={3} />
        {!presentationMode && <gridHelper args={[20, 20, "#253650", "#182231"]} position={[0, -0.395, 0]} />}
        <CameraRig preset={props.preset} focusTarget={props.focusTarget} />
      </Canvas>
      <div className={`model-spec-badge ${presentationMode ? "presentation" : "technical"}`}><strong>{studioMode ? "Studio inspection · E91 Touring pre-LCI" : presentationMode ? "Vehicle presentation · E91 Touring pre-LCI" : "Technical explorer · body and systems separated"}</strong><span>A22 Sparkling Graphite · S2HB 17-inch radial-spoke 160 · S386 rails · S402 roof · S522 xenon</span></div>
      <div className="model-legal-note">Original reference-driven E91 Touring technical model · no commercial 3D asset distributed</div>
    </div>
  );
}
