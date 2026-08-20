"use client";

import { ContactShadows, OrbitControls, RoundedBox } from "@react-three/drei";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { MeshTarget } from "@/lib/bmw/types";

export type VisibilityState = { body: boolean; engine: boolean; drivetrain: boolean; suspension: boolean; brakes: boolean; exhaust: boolean; electrical: boolean; interior: boolean };
export type CameraPreset = "perspective" | "front" | "rear" | "left" | "right" | "top" | "underside";

export const vehicleRegions = [
  "engine-bay", "front-left", "front-right", "rear-left", "rear-right", "front-suspension", "rear-suspension",
  "front-brakes", "rear-brakes", "wheels", "exhaust", "underbody", "transmission", "differential", "driveshaft",
  "front-bumper", "rear-bumper", "left-side-body", "right-side-body", "tailgate", "interior", "dashboard", "engine-electrical", "exterior-electrical",
  "headlights", "headlight-washers", "panorama-roof", "pdc", "mirrors", "hvac", "audio", "battery",
] as const;

type Props = {
  selectedRegion: string | null;
  onSelectRegion: (region: string) => void;
  visibility: VisibilityState;
  explode: number;
  preset: CameraPreset;
  focusTarget?: MeshTarget | null;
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

function Wheel({ x, z, region, brakeRegion, selected, onSelect, showBrakes }: { x: number; z: number; region: string; brakeRegion: string; selected: string | null; onSelect: (id: string) => void; showBrakes: boolean }) {
  return (
    <group position={[x, 0.08, z]}>
      <Selectable region={region} selected={selected === region || selected === "wheels"} onSelect={onSelect}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.62, 0.62, 0.3, 28]} /><meshStandardMaterial color="#11141a" roughness={0.72} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.38, 0.38, 0.315, 12]} /><meshStandardMaterial color="#aeb7c2" metalness={0.75} roughness={0.28} /></mesh>
      </Selectable>
      {showBrakes && <Selectable region={brakeRegion} selected={selected === brakeRegion} onSelect={onSelect}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.28, 0.28, 0.33, 24]} /><meshStandardMaterial color="#7d8793" metalness={0.7} roughness={0.3} /></mesh>
        <mesh position={[0.05, 0, z > 0 ? 0.18 : -0.18]} castShadow><boxGeometry args={[0.24, 0.42, 0.14]} /><meshStandardMaterial color="#e66732" roughness={0.4} /></mesh>
      </Selectable>}
    </group>
  );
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

function TechnicalWagon({ selectedRegion, onSelectRegion, visibility, explode }: Omit<Props, "preset" | "focusTarget">) {
  const bodyOffset = explode * 1.2;
  const engineOffset = explode * 1.5;
  const driveOffset = explode * 0.9;
  const axleOffset = explode * 1.05;
  const electricalOffset = explode * 1.8;
  return (
    <group rotation={[0, 0, 0]}>
      {visibility.body && <group position={[0, bodyOffset, 0]}>
        <Selectable region="left-side-body" selected={selectedRegion === "left-side-body"} onSelect={onSelectRegion}>
          <RoundedBox args={[5.9, 1.05, 0.16]} radius={0.16} smoothness={3} position={[-0.1, 0.85, 1.02]} castShadow><meshStandardMaterial color="#384a65" metalness={0.45} roughness={0.33} transparent opacity={0.88} /></RoundedBox>
        </Selectable>
        <Selectable region="right-side-body" selected={selectedRegion === "right-side-body"} onSelect={onSelectRegion}>
          <RoundedBox args={[5.9, 1.05, 0.16]} radius={0.16} smoothness={3} position={[-0.1, 0.85, -1.02]} castShadow><meshStandardMaterial color="#384a65" metalness={0.45} roughness={0.33} transparent opacity={0.88} /></RoundedBox>
        </Selectable>
        <Selectable region="front-bumper" selected={selectedRegion === "front-bumper"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.55, 0.7, 2.04]} radius={0.22} smoothness={3} position={[3.18, 0.58, 0]} castShadow><meshStandardMaterial color="#26364e" metalness={0.42} roughness={0.38} /></RoundedBox>
        </Selectable>
        <Selectable region="rear-bumper" selected={selectedRegion === "rear-bumper"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.42, 0.66, 2.04]} radius={0.2} smoothness={3} position={[-3.1, 0.55, 0]} castShadow><meshStandardMaterial color="#26364e" metalness={0.42} roughness={0.38} /></RoundedBox>
        </Selectable>
        <mesh position={[0.05, 0.44, 0]} castShadow><boxGeometry args={[5.8, 0.58, 1.9]} /><meshStandardMaterial color="#2e405c" metalness={0.42} roughness={0.34} /></mesh>
        <mesh position={[-0.55, 1.62, 0]} castShadow><boxGeometry args={[3.95, 1.15, 1.78]} /><meshStandardMaterial color="#334760" metalness={0.4} roughness={0.34} /></mesh>
        <mesh position={[1.8, 1.3, 0]} rotation={[0, 0, -0.19]} castShadow><boxGeometry args={[1.65, 0.72, 1.8]} /><meshStandardMaterial color="#344a68" metalness={0.42} roughness={0.34} /></mesh>
        <Selectable region="tailgate" selected={selectedRegion === "tailgate"} onSelect={onSelectRegion}>
          <mesh position={[-2.7, 1.45, 0]} rotation={[0, 0, 0.04]}><boxGeometry args={[0.16, 1.55, 1.76]} /><meshStandardMaterial color="#2d4059" metalness={0.42} roughness={0.34} /></mesh>
        </Selectable>
        <mesh position={[-0.55, 1.72, 0]}><boxGeometry args={[3.55, 0.76, 1.83]} /><meshPhysicalMaterial color="#111c29" metalness={0.2} roughness={0.2} transmission={0.25} transparent opacity={0.78} /></mesh>
        <Selectable region="panorama-roof" selected={selectedRegion === "panorama-roof"} onSelect={onSelectRegion}>
          <RoundedBox args={[2.42, 0.08, 1.42]} radius={0.08} smoothness={2} position={[-0.55, 2.12, 0]}><meshPhysicalMaterial color="#0a111a" roughness={0.12} metalness={0.1} transmission={0.42} transparent opacity={0.76} /></RoundedBox>
          <mesh position={[-0.58, 2.17, 0]}><boxGeometry args={[0.04, 0.04, 1.46]} /><meshStandardMaterial color="#7f91a6" metalness={0.5} /></mesh>
        </Selectable>
        <Selectable region="mirrors" selected={selectedRegion === "mirrors"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.42, 0.2, 0.28]} radius={0.08} smoothness={2} position={[1.18, 1.55, 1.23]}><meshStandardMaterial color="#30445f" metalness={0.42} roughness={0.32} /></RoundedBox>
          <RoundedBox args={[0.42, 0.2, 0.28]} radius={0.08} smoothness={2} position={[1.18, 1.55, -1.23]}><meshStandardMaterial color="#30445f" metalness={0.42} roughness={0.32} /></RoundedBox>
        </Selectable>
        <Selectable region="headlights" selected={selectedRegion === "headlights"} onSelect={onSelectRegion}>
          <mesh position={[3.24, 1.0, 0.62]}><boxGeometry args={[0.1, 0.3, 0.58]} /><meshStandardMaterial emissive="#e6f2ff" emissiveIntensity={2.2} color="#d9e9ff" /></mesh>
          <mesh position={[3.24, 1.0, -0.62]}><boxGeometry args={[0.1, 0.3, 0.58]} /><meshStandardMaterial emissive="#e6f2ff" emissiveIntensity={2.2} color="#d9e9ff" /></mesh>
        </Selectable>
        <Selectable region="headlight-washers" selected={selectedRegion === "headlight-washers"} onSelect={onSelectRegion}>
          <mesh position={[3.48, 0.74, 0.56]} rotation={[0, 0, -0.08]}><boxGeometry args={[0.025, 0.1, 0.25]} /><meshStandardMaterial color="#4f6078" metalness={0.4} /></mesh>
          <mesh position={[3.48, 0.74, -0.56]} rotation={[0, 0, -0.08]}><boxGeometry args={[0.025, 0.1, 0.25]} /><meshStandardMaterial color="#4f6078" metalness={0.4} /></mesh>
        </Selectable>
        <Selectable region="pdc" selected={selectedRegion === "pdc"} onSelect={onSelectRegion}>
          {[-0.72, -0.24, 0.24, 0.72].map((z) => <mesh key={`front-pdc-${z}`} position={[3.49, 0.49, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.055, 0.055, 0.028, 18]} /><meshStandardMaterial color="#6c7e97" emissive="#273950" emissiveIntensity={0.6} /></mesh>)}
          {[-0.72, -0.24, 0.24, 0.72].map((z) => <mesh key={`rear-pdc-${z}`} position={[-3.32, 0.48, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.055, 0.055, 0.028, 18]} /><meshStandardMaterial color="#6c7e97" emissive="#273950" emissiveIntensity={0.6} /></mesh>)}
        </Selectable>
      </group>}

      {visibility.engine && <group position={[engineOffset, -explode * 0.25, 0]}>
        <Selectable region="engine-bay" selected={selectedRegion === "engine-bay"} onSelect={onSelectRegion}>
          <RoundedBox args={[1.55, 0.92, 1.18]} radius={0.12} smoothness={2} position={[1.65, 0.8, 0]} castShadow><meshStandardMaterial color="#6e7681" metalness={0.68} roughness={0.38} /></RoundedBox>
          <mesh position={[1.62, 1.36, 0]}><boxGeometry args={[1.3, 0.2, 0.85]} /><meshStandardMaterial color="#171b21" /></mesh>
        </Selectable>
        <Selectable region="engine-electrical" selected={selectedRegion === "engine-electrical"} onSelect={onSelectRegion}>
          <mesh position={[1.35, 1.05 + electricalOffset * 0.3, -0.72]} castShadow><boxGeometry args={[0.46, 0.28, 0.34]} /><meshStandardMaterial color="#b8a33f" emissive="#453a12" /></mesh>
        </Selectable>
      </group>}

      {visibility.drivetrain && <group position={[0, -driveOffset, 0]}>
        <Selectable region="transmission" selected={selectedRegion === "transmission"} onSelect={onSelectRegion}>
          <mesh position={[0.55, 0.38, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><coneGeometry args={[0.52, 1.35, 12]} /><meshStandardMaterial color="#727985" metalness={0.72} roughness={0.35} /></mesh>
        </Selectable>
        <Selectable region="driveshaft" selected={selectedRegion === "driveshaft"} onSelect={onSelectRegion}>
          <mesh position={[-0.65, 0.21, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 2.1, 16]} /><meshStandardMaterial color="#9aa1aa" metalness={0.75} roughness={0.28} /></mesh>
        </Selectable>
        <Selectable region="differential" selected={selectedRegion === "differential"} onSelect={onSelectRegion}>
          <mesh position={[-1.92, 0.22, 0]} castShadow><dodecahedronGeometry args={[0.48, 0]} /><meshStandardMaterial color="#626a75" metalness={0.72} roughness={0.38} /></mesh>
        </Selectable>
      </group>}

      {visibility.suspension && <group position={[0, -axleOffset, 0]}>
        <Selectable region="front-suspension" selected={selectedRegion === "front-suspension"} onSelect={onSelectRegion}>
          <mesh position={[2.0, 0.12, 0]}><boxGeometry args={[0.34, 0.24, 2.15]} /><meshStandardMaterial color="#536577" metalness={0.6} roughness={0.42} /></mesh>
          <mesh position={[2.0, 0.72, 0.82]}><cylinderGeometry args={[0.1, 0.1, 1.15, 12]} /><meshStandardMaterial color="#56738e" /></mesh>
          <mesh position={[2.0, 0.72, -0.82]}><cylinderGeometry args={[0.1, 0.1, 1.15, 12]} /><meshStandardMaterial color="#56738e" /></mesh>
        </Selectable>
        <Selectable region="rear-suspension" selected={selectedRegion === "rear-suspension"} onSelect={onSelectRegion}>
          <mesh position={[-1.95, 0.12, 0]}><boxGeometry args={[0.44, 0.3, 2.18]} /><meshStandardMaterial color="#536577" metalness={0.6} roughness={0.42} /></mesh>
          <mesh position={[-1.95, 0.72, 0.82]}><cylinderGeometry args={[0.1, 0.1, 1.1, 12]} /><meshStandardMaterial color="#56738e" /></mesh>
          <mesh position={[-1.95, 0.72, -0.82]}><cylinderGeometry args={[0.1, 0.1, 1.1, 12]} /><meshStandardMaterial color="#56738e" /></mesh>
        </Selectable>
      </group>}

      <group position={[0, visibility.suspension ? -axleOffset : 0, 0]}>
        <Wheel x={2.0} z={1.08} region="front-left" brakeRegion="front-brakes" selected={selectedRegion} onSelect={onSelectRegion} showBrakes={visibility.brakes} />
        <Wheel x={2.0} z={-1.08} region="front-right" brakeRegion="front-brakes" selected={selectedRegion} onSelect={onSelectRegion} showBrakes={visibility.brakes} />
        <Wheel x={-1.95} z={1.08} region="rear-left" brakeRegion="rear-brakes" selected={selectedRegion} onSelect={onSelectRegion} showBrakes={visibility.brakes} />
        <Wheel x={-1.95} z={-1.08} region="rear-right" brakeRegion="rear-brakes" selected={selectedRegion} onSelect={onSelectRegion} showBrakes={visibility.brakes} />
      </group>

      {visibility.exhaust && <group position={[0, -explode * 1.3, -explode * 0.6]}>
        <Selectable region="exhaust" selected={selectedRegion === "exhaust"} onSelect={onSelectRegion}>
          <mesh position={[-0.4, -0.12, -0.38]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.12, 5.2, 14]} /><meshStandardMaterial color="#7e6e5d" metalness={0.55} roughness={0.46} /></mesh>
          <RoundedBox args={[0.9, 0.3, 0.52]} radius={0.12} smoothness={2} position={[-2.55, -0.1, -0.38]}><meshStandardMaterial color="#7a7167" metalness={0.54} roughness={0.4} /></RoundedBox>
          <RoundedBox args={[0.85, 0.35, 0.5]} radius={0.1} smoothness={2} position={[0.45, -0.1, -0.38]}><meshStandardMaterial color="#8a7763" metalness={0.58} roughness={0.42} /></RoundedBox>
        </Selectable>
      </group>}

      {visibility.interior && <group position={[0, bodyOffset + explode * 0.65, 0]}>
        <Selectable region="interior" selected={selectedRegion === "interior"} onSelect={onSelectRegion}>
          <mesh position={[-0.15, 1.15, 0.58]} rotation={[0, 0, -0.12]}><boxGeometry args={[0.65, 0.9, 0.12]} /><meshStandardMaterial color="#4d4039" /></mesh>
          <mesh position={[-0.15, 1.15, -0.58]} rotation={[0, 0, -0.12]}><boxGeometry args={[0.65, 0.9, 0.12]} /><meshStandardMaterial color="#4d4039" /></mesh>
        </Selectable>
        <Selectable region="dashboard" selected={selectedRegion === "dashboard"} onSelect={onSelectRegion}>
          <mesh position={[0.92, 1.28, 0]}><boxGeometry args={[0.44, 0.35, 1.56]} /><meshStandardMaterial color="#292a2e" /></mesh>
        </Selectable>
        <Selectable region="hvac" selected={selectedRegion === "hvac"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.34, 0.46, 0.62]} radius={0.06} smoothness={2} position={[0.58, 1.04, 0]}><meshStandardMaterial color="#39788f" emissive="#123745" emissiveIntensity={0.7} /></RoundedBox>
        </Selectable>
        <Selectable region="audio" selected={selectedRegion === "audio"} onSelect={onSelectRegion}>
          <mesh position={[0.67, 1.38, 0]}><boxGeometry args={[0.14, 0.17, 0.5]} /><meshStandardMaterial color="#617eb2" emissive="#1d3562" emissiveIntensity={0.8} /></mesh>
          <mesh position={[-0.25, 1.1, 0.93]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.04, 18]} /><meshStandardMaterial color="#253e63" /></mesh>
          <mesh position={[-0.25, 1.1, -0.93]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.04, 18]} /><meshStandardMaterial color="#253e63" /></mesh>
        </Selectable>
      </group>}

      {visibility.electrical && <group position={[0, electricalOffset, explode * 1.3]}>
        <Selectable region="exterior-electrical" selected={selectedRegion === "exterior-electrical"} onSelect={onSelectRegion}>
          <mesh position={[-1.1, 0.55, 0]}><boxGeometry args={[1.6, 0.08, 0.08]} /><meshStandardMaterial color="#e5b843" emissive="#5d3e08" /></mesh>
        </Selectable>
        <Selectable region="battery" selected={selectedRegion === "battery"} onSelect={onSelectRegion}>
          <RoundedBox args={[0.7, 0.36, 0.42]} radius={0.05} smoothness={2} position={[-2.2, 0.36, -0.58]}><meshStandardMaterial color="#3c4654" metalness={0.2} roughness={0.6} /></RoundedBox>
          <mesh position={[-2.05, 0.58, -0.7]}><boxGeometry args={[0.12, 0.05, 0.12]} /><meshStandardMaterial color="#c94f45" emissive="#401511" /></mesh>
        </Selectable>
      </group>}

      <Selectable region="underbody" selected={selectedRegion === "underbody"} onSelect={onSelectRegion}>
        <mesh position={[0, -0.18 - explode * 0.25, 0]}><boxGeometry args={[5.5, 0.08, 1.72]} /><meshStandardMaterial color="#25303b" transparent opacity={0.58} /></mesh>
      </Selectable>
    </group>
  );
}

export default function Vehicle3D(props: Props) {
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);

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
          <g className={selected("headlights")} onClick={() => props.onSelectRegion("headlights")}><rect x="132" y="232" width="42" height="25" rx="8" fill="#dcecff" stroke="#77a8e8" strokeWidth="3"/></g>
          <g className={selected("pdc")} onClick={() => props.onSelectRegion("pdc")}><circle cx="145" cy="278" r="7" fill="#87a1bf"/><circle cx="795" cy="278" r="7" fill="#87a1bf"/></g>
          <g className={selected("front-left")} onClick={() => props.onSelectRegion("front-left")}><circle cx="254" cy="294" r="67" fill="#111722" stroke="#73839a" strokeWidth="10"/><circle cx="254" cy="294" r="34" fill="#9ba7b5"/></g>
          <g className={selected("rear-left")} onClick={() => props.onSelectRegion("rear-left")}><circle cx="678" cy="294" r="67" fill="#111722" stroke="#73839a" strokeWidth="10"/><circle cx="678" cy="294" r="34" fill="#9ba7b5"/></g>
          <path className={selected("driveshaft")} onClick={() => props.onSelectRegion("driveshaft")} d="M345 323 L617 323" stroke="#f1b45b" strokeWidth="13" strokeLinecap="round"/>
          <circle className={selected("differential")} onClick={() => props.onSelectRegion("differential")} cx="632" cy="323" r="27" fill="#d1844e"/>
          <path className={selected("exhaust")} onClick={() => props.onSelectRegion("exhaust")} d="M196 355 C350 377 573 367 769 348" fill="none" stroke="#a68a70" strokeWidth="12"/>
          <text x="450" y="405" textAnchor="middle">WebGL is unavailable here — use the selectable technical fallback</text>
        </svg>
        <div className="model-legal-note">The full rotatable Three.js model loads automatically on WebGL-capable devices</div>
      </div>
    );
  }

  return (
    <div className="vehicle-canvas" aria-label="Interactive original low-poly BMW E91 Touring technical model">
      <Canvas shadows dpr={[1, 1.65]} camera={{ position: [7.2, 4.4, 8.5], fov: 40 }} gl={{ antialias: true, powerPreference: "high-performance" }}>
        <color attach="background" args={["#090d14"]} />
        <fog attach="fog" args={["#090d14", 12, 24]} />
        <ambientLight intensity={0.72} />
        <directionalLight position={[5, 9, 6]} intensity={2.7} castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[-5, 3, -4]} intensity={1.3} color="#6c8dff" />
        <Suspense fallback={null}>
          <TechnicalWagon selectedRegion={props.selectedRegion} onSelectRegion={props.onSelectRegion} visibility={props.visibility} explode={props.explode} />
        </Suspense>
        <ContactShadows position={[0, -1.2, 0]} opacity={0.4} scale={11} blur={2.2} far={4} />
        <gridHelper args={[20, 20, "#253650", "#182231"]} position={[0, -1.18, 0]} />
        <CameraRig preset={props.preset} focusTarget={props.focusTarget} />
      </Canvas>
      <div className="model-legal-note">Original procedural E91 Touring-style technical model · no commercial 3D asset distributed</div>
    </div>
  );
}
