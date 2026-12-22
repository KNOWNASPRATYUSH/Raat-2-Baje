import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  SIDEWALK_BOTTOM,
  SIDEWALK_TOP,
  STREET_BUILDINGS,
  STREET_NPCS,
  WORLD_WIDTH,
  type StreetBuilding,
  type StreetNpc,
} from '../data/world';
import type { GameState, NpcId, PlayerPosition } from '../types/game';
import { sound } from '../utils/sound';

export type NearbyTarget =
  | { type: 'npc'; npc: StreetNpc; isQuest: boolean }
  | { type: 'building'; building: StreetBuilding }
  | null;

interface Mohalla3DCanvasProps {
  game: GameState;
  questNpcId: NpcId | null;
  paused: boolean;
  mobileDir: { dx: number; dy: number };
  onPositionCommit: (pos: PlayerPosition) => void;
  onNearbyChange: (target: NearbyTarget) => void;
  onInteract: (target: NonNullable<NearbyTarget>) => void;
}

interface LabelItem {
  id: string;
  x: number;
  y: number;
  text: string;
  isQuest?: boolean;
  isPlayer?: boolean;
  isNearby?: boolean;
}

interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
}

const SCALE_X = 0.05;
const SCALE_Z = 0.08;
const to3DX = (wx: number) => (wx - 1200) * SCALE_X;
const to3DZ = (wy: number) => (wy - 330) * SCALE_Z;
const toWorldX = (x3d: number) => x3d / SCALE_X + 1200;
const toWorldY = (z3d: number) => z3d / SCALE_Z + 330;

export const Mohalla3DCanvas: React.FC<Mohalla3DCanvasProps> = ({
  game,
  questNpcId,
  paused,
  mobileDir,
  onPositionCommit,
  onNearbyChange,
  onInteract,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<PlayerPosition>({ ...game.playerPos });
  const targetClickRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const walkPhaseRef = useRef(0);
  const stepCooldownRef = useRef(0);
  const lastNearbyKeyRef = useRef('');
  const yawRef = useRef(0);
  const dragRef = useRef<{ active: boolean; lastX: number; moved: boolean }>({
    active: false,
    lastX: 0,
    moved: false,
  });

  const [labels, setLabels] = useState<LabelItem[]>([]);
  const [promptLabel, setPromptLabel] = useState<{ x: number; y: number; text: string } | null>(
    null
  );

  const mobileDirRef = useRef(mobileDir);
  const gameRef = useRef(game);
  const questNpcRef = useRef(questNpcId);
  const pausedRef = useRef(paused);

  useEffect(() => {
    mobileDirRef.current = mobileDir;
    gameRef.current = game;
    questNpcRef.current = questNpcId;
    pausedRef.current = paused;
  }, [mobileDir, game, questNpcId, paused]);

  const getNearestTarget = (wx: number, wy: number): NearbyTarget => {
    const g = gameRef.current;
    let bestNpc: { npc: StreetNpc; dist: number } | null = null;
    for (const npc of STREET_NPCS) {
      if (npc.isVisible && !npc.isVisible(g)) continue;
      const dist = Math.hypot(npc.x - wx, npc.y - wy);
      if (dist < 72 && (!bestNpc || dist < bestNpc.dist)) {
        bestNpc = { npc, dist };
      }
    }
    if (bestNpc) {
      return {
        type: 'npc',
        npc: bestNpc.npc,
        isQuest: !g.questCompletedForAge && bestNpc.npc.id === questNpcRef.current,
      };
    }

    let bestBld: { bld: StreetBuilding; dist: number } | null = null;
    for (const bld of STREET_BUILDINGS) {
      const dist = Math.abs(bld.x - wx);
      if (dist < 95 && wy < 355 && (!bestBld || dist < bestBld.dist)) {
        bestBld = { bld, dist };
      }
    }
    if (bestBld) {
      return { type: 'building', building: bestBld.bld };
    }
    return null;
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      keysRef.current[k] = true;
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        targetClickRef.current = null;
      }
      if (k === 'e' || k === ' ' || k === 'enter') {
        const nearby = getNearestTarget(posRef.current.x, posRef.current.y);
        if (nearby) onInteract(nearby);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onInteract]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = Math.round(Math.min(520, Math.max(360, width * 0.5)));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 220);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xffe8cc, 0x292524, 0.75);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff3d6, 1.35);
    sunLight.position.set(22, 34, 18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 120;
    sunLight.shadow.camera.left = -45;
    sunLight.shadow.camera.right = 45;
    sunLight.shadow.camera.top = 30;
    sunLight.shadow.camera.bottom = -30;
    scene.add(sunLight);

    // Ground: Asphalt Road + Raised Sidewalk + Back Lawn
    const roadGeo = new THREE.PlaneGeometry(150, 18);
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.9 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, 5.2);
    road.receiveShadow = true;
    scene.add(road);

    // Dashed Road Line
    for (let dx = -64; dx <= 64; dx += 4.5) {
      const dash = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 0.18),
        new THREE.MeshBasicMaterial({ color: 0xe7e5e4 })
      );
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, 0.015, 4.5);
      scene.add(dash);
    }

    // Raised Sidewalk
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(150, 0.22, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85 })
    );
    sidewalk.position.set(0, 0.11, -3.8);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);

    // Back Ground behind houses
    const backGround = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 40),
      new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 1 })
    );
    backGround.rotation.x = -Math.PI / 2;
    backGround.position.set(0, -0.02, -20);
    scene.add(backGround);

    // Build 3D Indian Landmarks
    const windowMeshes: THREE.Mesh[] = [];
    const lampLights: THREE.PointLight[] = [];
    const steamParticles: THREE.Mesh[] = [];

    buildIndianStreet3D(scene, windowMeshes, lampLights, steamParticles);

    // Player 3D Rig
    const gInit = gameRef.current;
    const playerRig = createCharacterRig({
      skinTone: gInit.avatar.skinTone,
      hairColor: gInit.avatar.hairColor,
      shirtColor:
        gInit.avatar.outfit === 'uniform'
          ? '#f5f5f4'
          : gInit.avatar.outfit === 'formal'
            ? '#334155'
            : gInit.avatar.outfitColor,
      pantsColor: gInit.avatar.outfit === 'uniform' ? '#44403c' : '#1e293b',
      glasses: gInit.avatar.glasses,
      beard: gInit.age >= 17 && gInit.avatar.facialHair !== 'none',
      scale: gInit.age < 13 ? 0.82 : 1,
    });
    playerRig.group.position.set(to3DX(posRef.current.x), 0.22, to3DZ(posRef.current.y));
    scene.add(playerRig.group);

    // NPC 3D Rigs
    const npcRigs = new Map<NpcId, CharacterRig>();
    for (const npc of STREET_NPCS) {
      const rig = createCharacterRig({
        skinTone: npc.skinTone,
        hairColor: npc.hairColor,
        shirtColor: npc.shirtColor,
        pantsColor: npc.isFemale ? npc.shirtColor : '#1e293b',
        glasses: false,
        beard: false,
        scale: 1,
        isFemale: npc.isFemale,
      });
      rig.group.position.set(to3DX(npc.x), 0.22, to3DZ(npc.y));
      scene.add(rig.group);
      npcRigs.set(npc.id, rig);
    }

    // Raycaster for Click/Tap-to-Walk
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.22);

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      dragRef.current = { active: true, lastX: e.clientX, moved: false };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      if (Math.abs(dx) > 3) dragRef.current.moved = true;
      dragRef.current.lastX = e.clientX;
      yawRef.current = Math.max(-0.75, Math.min(0.75, yawRef.current - dx * 0.004));
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const wasMoved = dragRef.current.moved;
      dragRef.current.active = false;
      if (wasMoved || pausedRef.current) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hit)) {
        const wx = Math.max(55, Math.min(WORLD_WIDTH - 55, toWorldX(hit.x)));
        const wy = Math.max(SIDEWALK_TOP + 8, Math.min(SIDEWALK_BOTTOM, toWorldY(hit.z)));
        const nearby = getNearestTarget(posRef.current.x, posRef.current.y);
        if (nearby) {
          const tx = nearby.type === 'npc' ? nearby.npc.x : nearby.building.x;
          if (Math.abs(wx - tx) < 48) {
            onInteract(nearby);
            return;
          }
        }
        targetClickRef.current = { x: wx, y: wy };
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = Math.round(Math.min(520, Math.max(360, w * 0.5)));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation Loop
    let animId = 0;
    let lastTime = performance.now();
    let commitTimer = 0;
    let uiLabelTimer = 0;
    const camPos = new THREE.Vector3(to3DX(posRef.current.x), 5.4, 12);
    const lookTarget = new THREE.Vector3(to3DX(posRef.current.x), 1.4, 0);

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const g = gameRef.current;
      const pos = posRef.current;

      // Update Sky / Fog / Lighting by Time of Day
      applyTimeLighting(scene, hemiLight, sunLight, windowMeshes, lampLights, g.timeOfDay);

      // Animate Chai Steam
      steamParticles.forEach((p, idx) => {
        p.position.y = 1.65 + (((now * 0.0012 + idx * 0.33) % 1) * 1.1);
        const s = 0.7 + ((now * 0.001 + idx * 0.33) % 1) * 0.8;
        p.scale.setScalar(s);
      });

      // Player Movement
      let dx = 0;
      let dy = 0;
      if (!pausedRef.current) {
        const keys = keysRef.current;
        if (keys['a'] || keys['arrowleft']) dx -= 1;
        if (keys['d'] || keys['arrowright']) dx += 1;
        if (keys['w'] || keys['arrowup']) dy -= 1;
        if (keys['s'] || keys['arrowdown']) dy += 1;

        if (dx === 0 && dy === 0 && (mobileDirRef.current.dx !== 0 || mobileDirRef.current.dy !== 0)) {
          dx = mobileDirRef.current.dx;
          dy = mobileDirRef.current.dy;
        }
        if (dx === 0 && dy === 0 && targetClickRef.current) {
          const tx = targetClickRef.current.x - pos.x;
          const ty = targetClickRef.current.y - pos.y;
          const dist = Math.hypot(tx, ty);
          if (dist > 6) {
            dx = tx / dist;
            dy = ty / dist;
          } else {
            targetClickRef.current = null;
          }
        }
      }

      const speed = 225;
      const isMoving = Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05;
      if (isMoving) {
        const len = Math.hypot(dx, dy) || 1;
        pos.x = Math.max(55, Math.min(WORLD_WIDTH - 55, pos.x + (dx / len) * speed * dt));
        pos.y = Math.max(
          SIDEWALK_TOP + 8,
          Math.min(SIDEWALK_BOTTOM, pos.y + (dy / len) * speed * 0.7 * dt)
        );
        if (dx < -0.05) pos.facing = 'left';
        else if (dx > 0.05) pos.facing = 'right';
        walkPhaseRef.current += dt * 11;

        stepCooldownRef.current -= dt;
        if (stepCooldownRef.current <= 0) {
          stepCooldownRef.current = 0.32;
          sound.playStep();
        }
      } else {
        walkPhaseRef.current = 0;
      }

      const px3 = to3DX(pos.x);
      const pz3 = to3DZ(pos.y);
      playerRig.group.position.set(px3, pos.y < 332 ? 0.22 : 0.02, pz3);
      const targetRot = Math.atan2(dx, dy);
      if (isMoving) {
        playerRig.group.rotation.y = targetRot;
      }
      const swing = Math.sin(walkPhaseRef.current) * 0.6;
      playerRig.leftLeg.rotation.x = swing;
      playerRig.rightLeg.rotation.x = -swing;
      playerRig.leftArm.rotation.x = -swing * 0.8;
      playerRig.rightArm.rotation.x = swing * 0.8;

      // Update NPC visibility & subtle idle bob
      for (const npc of STREET_NPCS) {
        const rig = npcRigs.get(npc.id);
        if (!rig) continue;
        const visible = !npc.isVisible || npc.isVisible(g);
        rig.group.visible = visible;
        if (visible) {
          rig.group.position.y = 0.22 + Math.sin(now * 0.003 + npc.x) * 0.03;
          rig.group.lookAt(px3, 0.22, pz3);
        }
      }

      // Smooth 3D Follow Camera with Orbit Yaw
      const camDist = 11.5;
      const desiredCamX = px3 + Math.sin(yawRef.current) * camDist;
      const desiredCamZ = pz3 + Math.cos(yawRef.current) * camDist;
      camPos.lerp(new THREE.Vector3(desiredCamX, 5.2, desiredCamZ), 0.09);
      camera.position.copy(camPos);
      lookTarget.lerp(new THREE.Vector3(px3, 1.5, pz3 - 1.2), 0.12);
      camera.lookAt(lookTarget);

      sunLight.position.set(px3 + 18, 30, 16);
      sunLight.target.position.set(px3, 0, 0);
      sunLight.target.updateMatrixWorld();

      renderer.render(scene, camera);

      // Commit position & nearby state
      commitTimer += dt;
      if (commitTimer > 0.45 && isMoving) {
        commitTimer = 0;
        onPositionCommit({ ...pos });
      }

      const nearby = getNearestTarget(pos.x, pos.y);
      const nearbyKey =
        nearby?.type === 'npc'
          ? `npc:${nearby.npc.id}:${nearby.isQuest}`
          : nearby?.type === 'building'
            ? `bld:${nearby.building.id}`
            : '';
      if (nearbyKey !== lastNearbyKeyRef.current) {
        lastNearbyKeyRef.current = nearbyKey;
        onNearbyChange(nearby);
      }

      // Project 3D positions to 2D overlay labels at ~20Hz for smooth HUD
      uiLabelTimer += dt;
      if (uiLabelTimer > 0.045) {
        uiLabelTimer = 0;
        const cw = renderer.domElement.clientWidth;
        const ch = renderer.domElement.clientHeight;
        const nextLabels: LabelItem[] = [];

        const project = (wx: number, wy: number, wz: number) => {
          const v = new THREE.Vector3(wx, wy, wz).project(camera);
          if (v.z > 1) return null;
          return {
            x: ((v.x + 1) / 2) * cw,
            y: ((-v.y + 1) / 2) * ch,
          };
        };

        const pProj = project(px3, 2.35, pz3);
        if (pProj) {
          nextLabels.push({
            id: 'player',
            x: pProj.x,
            y: pProj.y,
            text: `${g.firstName} (You)`,
            isPlayer: true,
          });
        }

        for (const npc of STREET_NPCS) {
          if (npc.isVisible && !npc.isVisible(g)) continue;
          const proj = project(to3DX(npc.x), 2.4, to3DZ(npc.y));
          if (!proj || proj.x < -40 || proj.x > cw + 40) continue;
          const isQuest = !g.questCompletedForAge && npc.id === questNpcRef.current;
          const isNear = nearby?.type === 'npc' && nearby.npc.id === npc.id;
          nextLabels.push({
            id: npc.id,
            x: proj.x,
            y: proj.y,
            text: npc.name(g),
            isQuest,
            isNearby: isNear,
          });
        }

        setLabels(nextLabels);

        if (nearby && !pausedRef.current) {
          const tx = nearby.type === 'npc' ? to3DX(nearby.npc.x) : to3DX(nearby.building.x);
          const tz = nearby.type === 'npc' ? to3DZ(nearby.npc.y) : -5;
          const ty = nearby.type === 'npc' ? 2.95 : 4.2;
          const p = project(tx, ty, tz);
          if (p) {
            setPromptLabel({
              x: p.x,
              y: p.y,
              text:
                nearby.type === 'npc'
                  ? `[E] ${nearby.isQuest ? '⭐ ' : ''}Talk to ${nearby.npc.name(g)}`
                  : `[E] ${nearby.building.actionHint(g)}`,
            });
          } else {
            setPromptLabel(null);
          }
        } else {
          setPromptLabel(null);
        }
      }

      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [onInteract, onNearbyChange, onPositionCommit]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-stone-800 shadow-2xl bg-stone-950 select-none touch-none">
      <div ref={mountRef} className="w-full cursor-grab active:cursor-grabbing touch-none" />

      {/* Projected 3D Nameplates & Quest Markers */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((lbl) => (
          <div
            key={lbl.id}
            style={{ left: `${lbl.x}px`, top: `${lbl.y}px` }}
            className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
          >
            {lbl.isQuest && (
              <span className="mb-1 w-6 h-6 rounded-full bg-amber-500 text-stone-950 font-black text-sm flex items-center justify-center shadow-lg animate-bounce">
                !
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap shadow ${
                lbl.isPlayer
                  ? 'bg-amber-500/90 text-stone-950'
                  : lbl.isNearby
                    ? 'bg-stone-900/95 text-amber-300 border border-amber-400/60'
                    : 'bg-stone-950/75 text-stone-200'
              }`}
            >
              {lbl.text}
            </span>
          </div>
        ))}

        {promptLabel && (
          <div
            style={{ left: `${promptLabel.x}px`, top: `${promptLabel.y}px` }}
            className="absolute -translate-x-1/2 -translate-y-full px-3 py-1 rounded-full bg-stone-950/95 border border-amber-400 text-amber-200 text-xs font-bold whitespace-nowrap shadow-xl"
          >
            {promptLabel.text}
          </div>
        )}
      </div>
    </div>
  );
};

function createCharacterRig(opts: {
  skinTone: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  glasses: boolean;
  beard: boolean;
  scale: number;
  isFemale?: boolean;
}): CharacterRig {
  const group = new THREE.Group();
  group.scale.setScalar(opts.scale);

  const legGeo = new THREE.BoxGeometry(0.24, 0.72, 0.24);
  const legMat = new THREE.MeshStandardMaterial({ color: opts.pantsColor, roughness: 0.8 });
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.16, 0.36, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(0.16, 0.36, 0);
  rightLeg.castShadow = true;
  group.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.75, 0.32),
    new THREE.MeshStandardMaterial({ color: opts.shirtColor, roughness: 0.75 })
  );
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;
  group.add(torso);

  const armGeo = new THREE.BoxGeometry(0.18, 0.64, 0.18);
  const armMat = new THREE.MeshStandardMaterial({ color: opts.skinTone, roughness: 0.7 });
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-0.4, 1.08, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.4, 1.08, 0);
  rightArm.castShadow = true;
  group.add(leftArm, rightArm);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.44, 0.44),
    new THREE.MeshStandardMaterial({ color: opts.skinTone, roughness: 0.65 })
  );
  head.position.set(0, 1.7, 0);
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(
    new THREE.BoxGeometry(0.47, 0.16, 0.47),
    new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.9 })
  );
  hair.position.set(0, 1.9, 0);
  group.add(hair);

  if (opts.isFemale) {
    const hairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.42, 0.14),
      new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.9 })
    );
    hairBack.position.set(0, 1.66, -0.2);
    group.add(hairBack);
  }

  // Eyes facing +Z
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
  const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
  lEye.position.set(-0.1, 1.72, 0.22);
  const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
  rEye.position.set(0.1, 1.72, 0.22);
  group.add(lEye, rEye);

  if (opts.glasses) {
    const gMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.04), gMat);
    bridge.position.set(0, 1.73, 0.24);
    group.add(bridge);
  }

  if (opts.beard) {
    const beard = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.14, 0.45),
      new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.9 })
    );
    beard.position.set(0, 1.54, 0.01);
    group.add(beard);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

function buildIndianStreet3D(
  scene: THREE.Scene,
  windowMeshes: THREE.Mesh[],
  lampLights: THREE.PointLight[],
  steamParticles: THREE.Mesh[]
) {
  const addBox = (
    w: number,
    h: number,
    d: number,
    color: number,
    x: number,
    y: number,
    z: number,
    cast = true
  ) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
    );
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };

  // 1. Apna Ghar (x = 210 -> -49.5)
  const homeX = to3DX(210);
  addBox(10, 6.2, 6, 0xfef3c7, homeX, 3.1, -10.5);
  addBox(10.5, 0.4, 6.5, 0xb45309, homeX, 6.4, -10.5);
  addBox(6, 0.25, 1.6, 0x78350f, homeX, 3.1, -6.8); // Balcony
  addBox(1.8, 3.0, 0.2, 0x7c2d12, homeX, 1.6, -7.45); // Door
  const hw = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x000000 })
  );
  hw.position.set(homeX - 2.8, 2.2, -7.45);
  scene.add(hw);
  windowMeshes.push(hw);
  // Papa's Scooter
  addBox(1.4, 0.5, 0.55, 0x047857, homeX + 3.4, 0.65, -6.6);
  addBox(0.25, 0.8, 0.4, 0x047857, homeX + 2.85, 1.1, -6.6);

  // 2. Sharma-ji Ka Ghar (x = 580 -> -31)
  const sharmaX = to3DX(580);
  addBox(9.5, 6.8, 6, 0xe0f2fe, sharmaX, 3.4, -10.5);
  addBox(10, 0.4, 6.5, 0x0369a1, sharmaX, 7.0, -10.5);
  addBox(1.4, 0.7, 0.5, 0xf8fafc, sharmaX - 2.6, 4.8, -7.3); // AC unit
  addBox(1.6, 3.1, 0.2, 0x1e293b, sharmaX, 1.65, -7.45);
  // Blue Sedan Car
  addBox(3.4, 0.8, 1.6, 0x1d4ed8, sharmaX - 2.4, 0.6, -5.8);
  addBox(1.8, 0.6, 1.4, 0x1e40af, sharmaX - 2.4, 1.25, -5.8);

  // 3. Gali Cricket Pitch (x = 960 -> -12)
  const pitchX = to3DX(960);
  addBox(9.5, 3.4, 0.6, 0xd6d3d1, pitchX, 1.7, -8.5);
  // 3D Stumps
  for (let s = -0.35; s <= 0.35; s += 0.35) {
    addBox(0.08, 1.3, 0.08, 0xffffff, pitchX + s, 0.85, -7.9);
  }
  addBox(0.85, 0.06, 0.08, 0xffffff, pitchX, 1.52, -7.9);

  // 4. Raju Chai Tapri (x = 1320 -> +6)
  const tapriX = to3DX(1320);
  addBox(6.8, 0.22, 4.2, 0xb45309, tapriX, 3.5, -9.2); // Tin roof
  addBox(6.2, 1.2, 2.2, 0xd97706, tapriX, 0.7, -8.8); // Counter
  addBox(0.25, 3.4, 0.25, 0x78350f, tapriX - 3, 1.7, -7.6);
  addBox(0.25, 3.4, 0.25, 0x78350f, tapriX + 3, 1.7, -7.6);
  // Kettle & 3D Steam
  addBox(0.45, 0.4, 0.45, 0xd6d3d1, tapriX, 1.5, -8.5);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    sp.position.set(tapriX + (i - 1) * 0.12, 1.8 + i * 0.3, -8.5);
    scene.add(sp);
    steamParticles.push(sp);
  }

  // 5. Gupta Kirana & Cyber Cafe (x = 1680 -> +24)
  const kiranaX = to3DX(1680);
  addBox(8.5, 5.2, 5.5, 0xfef08a, kiranaX, 2.6, -10.2);
  addBox(8.8, 0.9, 1.4, 0xdc2626, kiranaX, 4.4, -7.0); // Red awning

  // 6. School / Coaching / Metro Gate (x = 2080 -> +44)
  const gateX = to3DX(2080);
  addBox(9.5, 6.2, 5.5, 0x991b1b, gateX, 3.1, -10.5);
  addBox(2.8, 3.4, 0.3, 0x0c0a09, gateX, 1.8, -7.65);

  // Streetlamps & Trees along the entire street
  for (let lx = -54; lx <= 54; lx += 18) {
    addBox(0.22, 5.2, 0.22, 0x44403c, lx, 2.6, -0.6);
    addBox(1.1, 0.15, 0.2, 0x44403c, lx + 0.5, 5.15, -0.6);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    bulb.position.set(lx + 0.95, 5.0, -0.6);
    scene.add(bulb);

    const pt = new THREE.PointLight(0xfde047, 0, 18);
    pt.position.set(lx + 0.95, 4.8, -0.6);
    scene.add(pt);
    lampLights.push(pt);
  }

  // Neem Trees
  for (let tx = -42; tx <= 48; tx += 22) {
    addBox(0.55, 2.8, 0.55, 0x573b26, tx, 1.4, -14.5);
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.2, 0),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 })
    );
    crown.position.set(tx, 3.8, -14.5);
    crown.castShadow = true;
    scene.add(crown);
  }

  // Municipal Overhead Water Tank in Skyline
  addBox(0.4, 8, 0.4, 0x57534e, -18, 4, -24, false);
  addBox(0.4, 8, 0.4, 0x57534e, -14, 4, -24, false);
  addBox(5.2, 2.8, 5.2, 0x78716c, -16, 9.2, -24, false);
}

function applyTimeLighting(
  scene: THREE.Scene,
  hemi: THREE.HemisphereLight,
  sun: THREE.DirectionalLight,
  windows: THREE.Mesh[],
  lamps: THREE.PointLight[],
  timeOfDay: GameState['timeOfDay']
) {
  let skyHex = 0x7dd3fc;
  let sunIntensity = 1.35;
  let sunColor = 0xfff3d6;
  let hemiIntensity = 0.75;
  let lampIntensity = 0;
  let winEmissive = 0x000000;

  if (timeOfDay === 'morning') {
    skyHex = 0x93c5fd;
    sunColor = 0xfef08a;
    sunIntensity = 1.25;
  } else if (timeOfDay === 'afternoon') {
    skyHex = 0x38bdf8;
    sunColor = 0xffffff;
    sunIntensity = 1.5;
  } else if (timeOfDay === 'evening') {
    skyHex = 0xea580c;
    sunColor = 0xfb923c;
    sunIntensity = 0.95;
    hemiIntensity = 0.55;
    lampIntensity = 2.5;
    winEmissive = 0xfde047;
  } else {
    skyHex = 0x0f172a;
    sunColor = 0x93c5fd;
    sunIntensity = 0.35;
    hemiIntensity = 0.3;
    lampIntensity = 4.5;
    winEmissive = 0xfef08a;
  }

  scene.background = new THREE.Color(skyHex);
  scene.fog = new THREE.Fog(skyHex, 28, 85);
  sun.color.setHex(sunColor);
  sun.intensity = sunIntensity;
  hemi.intensity = hemiIntensity;

  for (const w of windows) {
    (w.material as THREE.MeshStandardMaterial).emissive.setHex(winEmissive);
  }
  for (const l of lamps) {
    l.intensity = lampIntensity;
  }
}
