import React, { useEffect, useRef } from 'react';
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
import {
  makeAsphaltTexture,
  makeSidewalkTexture,
  makeSignTexture,
} from '../utils/streetTextures';

export type NearbyTarget =
  | { type: 'npc'; npc: StreetNpc; isQuest: boolean }
  | { type: 'building'; building: StreetBuilding }
  | null;

export type CameraMode = 'pov' | 'third';

interface Mohalla3DCanvasProps {
  game: GameState;
  questNpcId: NpcId | null;
  cameraMode: CameraMode;
  paused: boolean;
  mobileDir: { dx: number; dy: number };
  onPositionCommit: (pos: PlayerPosition) => void;
  onNearbyChange: (target: NearbyTarget) => void;
  onInteract: (target: NonNullable<NearbyTarget>) => void;
}

interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
}

interface AmbientWalker {
  rig: CharacterRig;
  x: number;
  z: number;
  dir: number;
  speed: number;
  minX: number;
  maxX: number;
  phase: number;
}

const SCALE_X = 0.05;
const SCALE_Z = 0.08;
const to3DX = (wx: number) => (wx - 1200) * SCALE_X;
const to3DZ = (wy: number) => (wy - 330) * SCALE_Z;
const toWorldX = (x3d: number) => x3d / SCALE_X + 1200;
const toWorldY = (z3d: number) => z3d / SCALE_Z + 330;

function getAgeHeightScale(age: number): number {
  if (age <= 7) return 0.74;
  if (age <= 12) return 0.84;
  if (age <= 16) return 0.94;
  return 1.02;
}

export const Mohalla3DCanvas: React.FC<Mohalla3DCanvasProps> = ({
  game,
  questNpcId,
  cameraMode,
  paused,
  mobileDir,
  onPositionCommit,
  onNearbyChange,
  onInteract,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const npcLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const promptRef = useRef<HTMLDivElement | null>(null);

  const posRef = useRef<PlayerPosition>({ ...game.playerPos });
  const targetClickRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const walkPhaseRef = useRef(0);
  const stepCooldownRef = useRef(0);
  const lastNearbyKeyRef = useRef('');
  const yawRef = useRef(Math.PI * 0.5); // Start looking down the Indian street (+X)!
  const pitchRef = useRef(-0.04);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  const mobileDirRef = useRef(mobileDir);
  const gameRef = useRef(game);
  const questNpcRef = useRef(questNpcId);
  const cameraModeRef = useRef(cameraMode);
  const pausedRef = useRef(paused);
  const onInteractRef = useRef(onInteract);
  const onNearbyChangeRef = useRef(onNearbyChange);
  const onPositionCommitRef = useRef(onPositionCommit);

  useEffect(() => {
    mobileDirRef.current = mobileDir;
    gameRef.current = game;
    questNpcRef.current = questNpcId;
    cameraModeRef.current = cameraMode;
    pausedRef.current = paused;
    onInteractRef.current = onInteract;
    onNearbyChangeRef.current = onNearbyChange;
    onPositionCommitRef.current = onPositionCommit;
  }, [
    mobileDir,
    game,
    questNpcId,
    cameraMode,
    paused,
    onInteract,
    onNearbyChange,
    onPositionCommit,
  ]);

  const getNearestTarget = (wx: number, wy: number): NearbyTarget => {
    const g = gameRef.current;
    let bestNpc: { npc: StreetNpc; dist: number } | null = null;
    for (const npc of STREET_NPCS) {
      if (npc.isVisible && !npc.isVisible(g)) continue;
      const dist = Math.hypot(npc.x - wx, npc.y - wy);
      if (dist < 78 && (!bestNpc || dist < bestNpc.dist)) {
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
      if (dist < 105 && wy < 365 && (!bestBld || dist < bestBld.dist)) {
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
        if (nearby) onInteractRef.current(nearby);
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
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffe8cc, 0x292524, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff3d6, 1.3);
    sunLight.position.set(22, 34, 18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(512, 512);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    sunLight.shadow.camera.left = -35;
    sunLight.shadow.camera.right = 35;
    sunLight.shadow.camera.top = 25;
    sunLight.shadow.camera.bottom = -25;
    scene.add(sunLight);

    // Textured Asphalt Road
    const roadTex = makeAsphaltTexture();
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 14),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, 5.2);
    road.receiveShadow = true;
    scene.add(road);

    // Road Dashes & Yellow/Black Speed Breakers
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xe7e5e4 });
    const dashGeo = new THREE.PlaneGeometry(2.2, 0.16);
    for (let dx = -62; dx <= 62; dx += 4.6) {
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, 0.015, 4.5);
      scene.add(dash);
    }

    // Yellow-black Indian speed-breaker humps
    for (const bx of [-22, 16]) {
      for (let s = -4; s <= 4; s++) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.09, 1.1),
          new THREE.MeshStandardMaterial({ color: s % 2 === 0 ? 0xfacc15 : 0x18181b })
        );
        stripe.position.set(bx, 0.04, 4.5 + s * 1.1);
        scene.add(stripe);
      }
    }

    // Paved Sidewalk (North) & South Boundary Wall (360° open-world enclosure)
    const sidewalkTex = makeSidewalkTexture();
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(150, 0.22, 7.6),
      new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 })
    );
    sidewalk.position.set(0, 0.11, -3.8);
    sidewalk.receiveShadow = true;
    scene.add(sidewalk);

    // South Sidewalk + Park Wall + Peepal Chabutra (so 360° look has real Indian street!)
    const southSidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(150, 0.22, 3.6),
      new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 })
    );
    southSidewalk.position.set(0, 0.11, 13.6);
    southSidewalk.receiveShadow = true;
    scene.add(southSidewalk);

    const southWall = new THREE.Mesh(
      new THREE.BoxGeometry(150, 2.2, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xe7d3b0, roughness: 0.9 })
    );
    southWall.position.set(0, 1.1, 15.6);
    scene.add(southWall);

    // South Park Trees & Benches
    for (let tx = -48; tx <= 48; tx += 18) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.36, 3.2, 7),
        new THREE.MeshStandardMaterial({ color: 0x573b26, roughness: 0.9 })
      );
      trunk.position.set(tx, 1.6, 17.4);
      scene.add(trunk);
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.5, 0),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 })
      );
      crown.position.set(tx, 4.1, 17.4);
      scene.add(crown);

      // Green Park Bench
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.45, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x047857 })
      );
      bench.position.set(tx + 5, 0.45, 13.6);
      scene.add(bench);
    }

    const backGround = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 60),
      new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 1 })
    );
    backGround.rotation.x = -Math.PI / 2;
    backGround.position.set(0, -0.02, -25);
    scene.add(backGround);

    const windowMeshes: THREE.Mesh[] = [];
    const lampLights: THREE.PointLight[] = [];
    const steamParticles: THREE.Mesh[] = [];

    buildIndianStreet3D(scene, windowMeshes, lampLights, steamParticles);

    // Moving 3D Auto-Rickshaw
    const autoRickshaw = createAutoRickshaw();
    autoRickshaw.position.set(-45, 0.02, 6.8);
    scene.add(autoRickshaw);

    // Ambient Mohalla Walkers
    const walkers = createAmbientWalkers(scene);

    // Player 3D Rig
    const gInit = gameRef.current;
    const initScale = getAgeHeightScale(gInit.age);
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
      scale: initScale,
    });
    playerRig.group.position.set(to3DX(posRef.current.x), 0.22, to3DZ(posRef.current.y));
    scene.add(playerRig.group);

    // Key NPC Rigs
    const npcRigs = new Map<NpcId, CharacterRig>();
    for (const npc of STREET_NPCS) {
      const rig = createCharacterRig({
        skinTone: npc.skinTone,
        hairColor: npc.hairColor,
        shirtColor: npc.shirtColor,
        pantsColor: npc.isFemale ? npc.shirtColor : '#1e293b',
        glasses: false,
        beard: npc.id === 'papa' || npc.id === 'chaiwala',
        scale: 1.0,
        isFemale: npc.isFemale,
      });
      rig.group.position.set(to3DX(npc.x), 0.22, to3DZ(npc.y));
      scene.add(rig.group);
      npcRigs.set(npc.id, rig);
    }

    // Raycaster + Drag Look
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.22);

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragRef.current.moved = true;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      yawRef.current -= dx * 0.0045;
      pitchRef.current = Math.max(-0.45, Math.min(0.45, pitchRef.current - dy * 0.0035));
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
        const wy = Math.max(SIDEWALK_TOP + 8, Math.min(SIDEWALK_BOTTOM + 65, toWorldY(hit.z)));
        const nearby = getNearestTarget(posRef.current.x, posRef.current.y);
        if (nearby) {
          const tx = nearby.type === 'npc' ? nearby.npc.x : nearby.building.x;
          if (Math.abs(wx - tx) < 48) {
            onInteractRef.current(nearby);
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
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let animId = 0;
    let lastTime = performance.now();
    let commitTimer = 0;
    let lastTimeOfDay = '';
    const camPos = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    let autoX = -45;

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const g = gameRef.current;
      const pos = posRef.current;
      const playerScale = getAgeHeightScale(g.age);
      playerRig.group.scale.setScalar(playerScale);

      if (g.timeOfDay !== lastTimeOfDay) {
        lastTimeOfDay = g.timeOfDay;
        applyTimeLighting(scene, hemiLight, sunLight, windowMeshes, lampLights, g.timeOfDay);
      }

      // Chai Steam
      for (let i = 0; i < steamParticles.length; i++) {
        const p = steamParticles[i];
        p.position.y = 1.65 + (((now * 0.0012 + i * 0.33) % 1) * 1.1);
        p.scale.setScalar(0.7 + ((now * 0.001 + i * 0.33) % 1) * 0.8);
      }

      // Moving Auto-Rickshaw
      autoX += dt * 7.5;
      if (autoX > 65) autoX = -65;
      autoRickshaw.position.x = autoX;

      // Ambient Walkers
      for (const w of walkers) {
        w.x += w.dir * w.speed * dt;
        if (w.x > w.maxX) {
          w.x = w.maxX;
          w.dir = -1;
        } else if (w.x < w.minX) {
          w.x = w.minX;
          w.dir = 1;
        }
        w.phase += dt * 8;
        const sw = Math.sin(w.phase) * 0.5;
        w.rig.group.position.set(w.x, 0.22, w.z);
        w.rig.group.rotation.y = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        w.rig.leftLeg.rotation.x = sw;
        w.rig.rightLeg.rotation.x = -sw;
        w.rig.leftArm.rotation.x = -sw * 0.7;
        w.rig.rightArm.rotation.x = sw * 0.7;
      }

      // Player Movement (Camera-relative in 1st-Person POV & 3rd-Person!)
      let forwardInput = 0;
      let strafeInput = 0;
      if (!pausedRef.current) {
        const keys = keysRef.current;
        if (keys['w'] || keys['arrowup']) forwardInput += 1;
        if (keys['s'] || keys['arrowdown']) forwardInput -= 1;
        if (keys['d'] || keys['arrowright']) strafeInput += 1;
        if (keys['a'] || keys['arrowleft']) strafeInput -= 1;

        if (
          forwardInput === 0 &&
          strafeInput === 0 &&
          (mobileDirRef.current.dx !== 0 || mobileDirRef.current.dy !== 0)
        ) {
          strafeInput = mobileDirRef.current.dx;
          forwardInput = -mobileDirRef.current.dy;
        }
      }

      let moveWorldX = 0;
      let moveWorldZ = 0;
      if (forwardInput !== 0 || strafeInput !== 0) {
        targetClickRef.current = null;
        const sinY = Math.sin(yawRef.current);
        const cosY = Math.cos(yawRef.current);
        // Forward vector in 3D is (sinY, cosY) when looking along yaw
        moveWorldX = sinY * forwardInput + cosY * strafeInput;
        moveWorldZ = cosY * forwardInput - sinY * strafeInput;
      } else if (targetClickRef.current && !pausedRef.current) {
        const tx = targetClickRef.current.x - pos.x;
        const ty = targetClickRef.current.y - pos.y;
        const dist = Math.hypot(tx, ty);
        if (dist > 6) {
          moveWorldX = (tx / dist) * SCALE_X * 20;
          moveWorldZ = (ty / dist) * SCALE_Z * 12;
        } else {
          targetClickRef.current = null;
        }
      }

      const hasCycle = (g.ownedItems ?? []).includes('hero_cycle');
      const speed = hasCycle ? 280 : 225;
      const isMoving = Math.abs(moveWorldX) > 0.02 || Math.abs(moveWorldZ) > 0.02;

      if (isMoving) {
        const len = Math.hypot(moveWorldX, moveWorldZ) || 1;
        const nx = moveWorldX / len;
        const nz = moveWorldZ / len;
        pos.x = Math.max(55, Math.min(WORLD_WIDTH - 55, pos.x + nx * speed * dt));
        pos.y = Math.max(
          SIDEWALK_TOP + 8,
          Math.min(SIDEWALK_BOTTOM + 75, pos.y + nz * speed * 0.72 * dt)
        );
        if (nx < -0.1) pos.facing = 'left';
        else if (nx > 0.1) pos.facing = 'right';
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
      const groundY = pos.y < 332 || pos.y > 450 ? 0.22 : 0.02;
      playerRig.group.position.set(px3, groundY, pz3);

      const isPov = cameraModeRef.current === 'pov';
      playerRig.group.visible = !isPov;
      if (!isPov && isMoving) {
        playerRig.group.rotation.y = Math.atan2(moveWorldX, moveWorldZ);
      }

      const swing = Math.sin(walkPhaseRef.current) * 0.6;
      playerRig.leftLeg.rotation.x = swing;
      playerRig.rightLeg.rotation.x = -swing;
      playerRig.leftArm.rotation.x = -swing * 0.8;
      playerRig.rightArm.rotation.x = swing * 0.8;

      for (const npc of STREET_NPCS) {
        const rig = npcRigs.get(npc.id);
        if (!rig) continue;
        const visible = !npc.isVisible || npc.isVisible(g);
        rig.group.visible = visible;
        if (visible) {
          rig.group.position.y = 0.22 + Math.sin(now * 0.003 + npc.x) * 0.025;
          rig.group.lookAt(px3, 0.22, pz3);
        }
      }

      // === CAMERA UPDATE (1st-Person POV vs 3rd-Person) ===
      const sinY = Math.sin(yawRef.current);
      const cosY = Math.cos(yawRef.current);
      if (isPov) {
        const headBob = isMoving ? Math.sin(walkPhaseRef.current * 2) * 0.035 : 0;
        const eyeY = groundY + 1.66 * playerScale + headBob;
        camera.position.set(px3, eyeY, pz3);
        lookTarget.set(
          px3 + sinY * 10,
          eyeY + Math.sin(pitchRef.current) * 10,
          pz3 + cosY * 10
        );
        camera.lookAt(lookTarget);
      } else {
        const camDist = 8.5;
        camPos.set(
          px3 - sinY * camDist,
          groundY + 3.8 * playerScale - pitchRef.current * 2.5,
          pz3 - cosY * camDist
        );
        camera.position.lerp(camPos, 0.16);
        lookTarget.set(px3 + sinY * 2, groundY + 1.5 * playerScale, pz3 + cosY * 2);
        camera.lookAt(lookTarget);
      }

      sunLight.position.set(px3 + 18, 30, 16);
      sunLight.target.position.set(px3, 0, 0);
      sunLight.target.updateMatrixWorld();

      renderer.render(scene, camera);

      // Position commit throttled
      commitTimer += dt;
      if (commitTimer > 0.7 && isMoving) {
        commitTimer = 0;
        onPositionCommitRef.current({ ...pos });
      }

      // Nearby target check (only triggers React state when target actually changes!)
      const nearby = getNearestTarget(pos.x, pos.y);
      const nearbyKey =
        nearby?.type === 'npc'
          ? `npc:${nearby.npc.id}:${nearby.isQuest}`
          : nearby?.type === 'building'
            ? `bld:${nearby.building.id}`
            : '';
      if (nearbyKey !== lastNearbyKeyRef.current) {
        lastNearbyKeyRef.current = nearbyKey;
        onNearbyChangeRef.current(nearby);
      }

      // Zero-React-re-render DOM projection for NPC labels & prompt!
      const cw = renderer.domElement.clientWidth;
      const ch = renderer.domElement.clientHeight;
      for (const npc of STREET_NPCS) {
        const el = npcLabelRefs.current[npc.id];
        if (!el) continue;
        if (npc.isVisible && !npc.isVisible(g)) {
          el.style.display = 'none';
          continue;
        }
        projVec.set(to3DX(npc.x), 2.35, to3DZ(npc.y)).project(camera);
        if (projVec.z > 1 || projVec.z < -1) {
          el.style.display = 'none';
          continue;
        }
        const sx = ((projVec.x + 1) / 2) * cw;
        const sy = ((-projVec.y + 1) / 2) * ch;
        if (sx < -60 || sx > cw + 60 || sy < -30 || sy > ch + 30) {
          el.style.display = 'none';
          continue;
        }
        el.style.display = 'flex';
        el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
        const isQuest = !g.questCompletedForAge && npc.id === questNpcRef.current;
        const badge = el.querySelector('[data-quest]') as HTMLElement | null;
        if (badge) badge.style.display = isQuest ? 'flex' : 'none';
      }

      const pEl = promptRef.current;
      if (pEl) {
        if (nearby && !pausedRef.current) {
          const tx = nearby.type === 'npc' ? to3DX(nearby.npc.x) : to3DX(nearby.building.x);
          const tz = nearby.type === 'npc' ? to3DZ(nearby.npc.y) : -5.5;
          const ty = nearby.type === 'npc' ? 2.85 : 3.8;
          projVec.set(tx, ty, tz).project(camera);
          if (projVec.z <= 1 && projVec.z >= -1) {
            const sx = ((projVec.x + 1) / 2) * cw;
            const sy = ((-projVec.y + 1) / 2) * ch;
            pEl.style.display = 'block';
            pEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
            pEl.textContent =
              nearby.type === 'npc'
                ? `[E] ${nearby.isQuest ? '⭐ ' : ''}Talk to ${nearby.npc.name(g)}`
                : `[E] ${nearby.building.actionHint(g)}`;
          } else {
            pEl.style.display = 'none';
          }
        } else {
          pEl.style.display = 'none';
        }
      }

      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-stone-950 select-none touch-none">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing touch-none" />

      {/* Direct-DOM Projected Labels (Zero React Re-render Lag) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {STREET_NPCS.map((npc) => (
          <div
            key={npc.id}
            ref={(el) => {
              npcLabelRefs.current[npc.id] = el;
            }}
            style={{ display: 'none', left: 0, top: 0 }}
            className="absolute flex-col items-center will-change-transform"
          >
            <span
              data-quest="1"
              style={{ display: 'none' }}
              className="mb-1 w-6 h-6 rounded-full bg-amber-500 text-stone-950 font-black text-sm items-center justify-center shadow-lg animate-bounce"
            >
              !
            </span>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap shadow bg-stone-950/80 text-stone-100 border border-stone-700/60">
              {npc.name(game)}
            </span>
          </div>
        ))}

        <div
          ref={promptRef}
          style={{ display: 'none', left: 0, top: 0 }}
          className="absolute px-3 py-1 rounded-full bg-stone-950/95 border border-amber-400 text-amber-200 text-xs font-bold whitespace-nowrap shadow-xl will-change-transform"
        />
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
      new THREE.BoxGeometry(0.46, 0.44, 0.14),
      new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.9 })
    );
    hairBack.position.set(0, 1.66, -0.2);
    group.add(hairBack);

    // Saree pallu diagonal sash
    const pallu = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.78, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.8 })
    );
    pallu.scale.set(0.35, 1, 1);
    pallu.position.set(0.14, 1.08, 0);
    group.add(pallu);
  }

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

function createAutoRickshaw(): THREE.Group {
  const auto = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  const green = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  const black = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.35), green);
  base.position.set(0, 0.65, 0);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.3), yellow);
  hood.position.set(-0.1, 1.48, 0);
  const frontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.7, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.7 })
  );
  frontGlass.position.set(1.15, 1.42, 0);

  const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), black);
  w1.rotation.x = Math.PI / 2;
  w1.position.set(-0.9, 0.28, 0.65);
  const w2 = w1.clone();
  w2.position.set(-0.9, 0.28, -0.65);
  const w3 = w1.clone();
  w3.position.set(1.0, 0.28, 0);

  auto.add(base, hood, frontGlass, w1, w2, w3);
  return auto;
}

function createAmbientWalkers(scene: THREE.Scene): AmbientWalker[] {
  const specs = [
    { x: -35, z: -2.2, dir: 1, speed: 1.4, shirt: '#db2777', skin: '#c68b65', female: true },
    { x: 10, z: -3.2, dir: -1, speed: 1.2, shirt: '#0284c7', skin: '#d9a07e', female: false },
    { x: 28, z: -2.5, dir: 1, speed: 1.6, shirt: '#eab308', skin: '#9c6343', female: false },
    { x: -12, z: 13.4, dir: 1, speed: 1.1, shirt: '#16a34a', skin: '#e0ac8b', female: true },
  ];

  return specs.map((sp) => {
    const rig = createCharacterRig({
      skinTone: sp.skin,
      hairColor: '#1c1917',
      shirtColor: sp.shirt,
      pantsColor: sp.female ? sp.shirt : '#334155',
      glasses: false,
      beard: !sp.female,
      scale: 0.96,
      isFemale: sp.female,
    });
    scene.add(rig.group);
    return {
      rig,
      x: sp.x,
      z: sp.z,
      dir: sp.dir,
      speed: sp.speed,
      minX: -52,
      maxX: 52,
      phase: Math.random() * 6,
    };
  });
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

  const addSign = (
    text: string,
    sub: string,
    bg: string,
    fg: string,
    x: number,
    y: number,
    z: number,
    w = 5.4,
    h = 1.5
  ) => {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(text, sub, bg, fg) })
    );
    sign.position.set(x, y, z);
    scene.add(sign);
  };

  // 1. Apna Ghar
  const homeX = to3DX(210);
  addBox(10, 6.2, 6, 0xfef3c7, homeX, 3.1, -10.5);
  addBox(10.5, 0.4, 6.5, 0xb45309, homeX, 6.4, -10.5);
  addBox(6, 0.25, 1.6, 0x78350f, homeX, 3.1, -6.8);
  addBox(1.8, 3.0, 0.2, 0x7c2d12, homeX, 1.6, -7.45);
  addSign('अपना घर • APNA GHAR', 'MISHRA NIWAS', '#7c2d12', '#fef3c7', homeX, 5.2, -7.38, 4.8, 1.3);
  const hw = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x000000 })
  );
  hw.position.set(homeX - 2.8, 2.2, -7.45);
  scene.add(hw);
  windowMeshes.push(hw);
  // Papa's Scooter + Red Postbox nearby
  addBox(1.4, 0.5, 0.55, 0x047857, homeX + 3.4, 0.65, -6.6);
  addBox(0.25, 0.8, 0.4, 0x047857, homeX + 2.85, 1.1, -6.6);
  addBox(0.55, 1.4, 0.55, 0xdc2626, homeX - 5.2, 0.8, -5.8); // Indian Red Postbox

  // 2. Sharma-ji Ka Ghar
  const sharmaX = to3DX(580);
  addBox(9.5, 6.8, 6, 0xe0f2fe, sharmaX, 3.4, -10.5);
  addBox(10, 0.4, 6.5, 0x0369a1, sharmaX, 7.0, -10.5);
  addSign('SHARMA VILLA', '99%ile CLUB', '#0369a1', '#ffffff', sharmaX, 5.5, -7.38, 4.6, 1.3);
  addBox(1.4, 0.7, 0.5, 0xf8fafc, sharmaX - 2.6, 4.8, -7.3);
  addBox(1.6, 3.1, 0.2, 0x1e293b, sharmaX, 1.65, -7.45);
  addBox(3.4, 0.8, 1.6, 0x1d4ed8, sharmaX - 2.4, 0.6, -5.8);
  addBox(1.8, 0.6, 1.4, 0x1e40af, sharmaX - 2.4, 1.25, -5.8);

  // 3. Gali Cricket Pitch
  const pitchX = to3DX(960);
  addBox(9.5, 3.4, 0.6, 0xd6d3d1, pitchX, 1.7, -8.5);
  addSign('GALI CRICKET PITCH', 'WINDOW BREAK = ₹50 FINE', '#3f3f46', '#fde047', pitchX, 2.7, -8.15, 4.4, 1.0);
  for (let s = -0.35; s <= 0.35; s += 0.35) {
    addBox(0.08, 1.3, 0.08, 0xffffff, pitchX + s, 0.85, -7.9);
  }
  addBox(0.85, 0.06, 0.08, 0xffffff, pitchX, 1.52, -7.9);

  // 4. Raju Chai Tapri + Plastic Stools + Sheru the Dog
  const tapriX = to3DX(1320);
  addBox(6.8, 0.22, 4.2, 0xb45309, tapriX, 3.5, -9.2);
  addBox(6.2, 1.2, 2.2, 0xd97706, tapriX, 0.7, -8.8);
  addBox(0.25, 3.4, 0.25, 0x78350f, tapriX - 3, 1.7, -7.6);
  addBox(0.25, 3.4, 0.25, 0x78350f, tapriX + 3, 1.7, -7.6);
  addSign('राजू चाय टपरी • CHAI', 'ADRAK CHAI ₹10', '#92400e', '#fef08a', tapriX, 4.1, -7.1, 4.8, 1.2);
  addBox(0.45, 0.4, 0.45, 0xd6d3d1, tapriX, 1.5, -8.5);
  // Plastic Red Stools
  addBox(0.55, 0.45, 0.55, 0xef4444, tapriX - 1.6, 0.42, -6.5);
  addBox(0.55, 0.45, 0.55, 0x3b82f6, tapriX + 1.6, 0.42, -6.5);
  // Sheru the Street Dog
  addBox(0.75, 0.45, 0.35, 0xd97706, tapriX + 3.2, 0.45, -6.2);
  addBox(0.32, 0.32, 0.32, 0xb45309, tapriX + 3.55, 0.7, -6.2);

  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    sp.position.set(tapriX + (i - 1) * 0.12, 1.8 + i * 0.3, -8.5);
    scene.add(sp);
    steamParticles.push(sp);
  }

  // 5. Gupta Kirana & Cyber Cafe
  const kiranaX = to3DX(1680);
  addBox(8.5, 5.2, 5.5, 0xfef08a, kiranaX, 2.6, -10.2);
  addBox(8.8, 0.9, 1.4, 0xdc2626, kiranaX, 4.4, -7.0);
  addSign('गुप्ता किराना & CYBER CAFE', 'HISAAB • MARKET • JOBS', '#b91c1c', '#ffffff', kiranaX, 5.7, -7.35, 5.6, 1.4);

  // 6. School / Coaching / Metro Gate
  const gateX = to3DX(2080);
  addBox(9.5, 6.2, 5.5, 0x991b1b, gateX, 3.1, -10.5);
  addBox(2.8, 3.4, 0.3, 0x0c0a09, gateX, 1.8, -7.65);
  addSign('VIDYALAYA / METRO GATE', 'STUDY • WORK • GRIND', '#1e293b', '#38bdf8', gateX, 5.3, -7.6, 5.6, 1.4);

  // Streetlamps + Overhead Electric Wires
  for (let lx = -54; lx <= 54; lx += 18) {
    addBox(0.22, 5.6, 0.22, 0x44403c, lx, 2.8, -0.6);
    addBox(1.1, 0.15, 0.2, 0x44403c, lx + 0.5, 5.5, -0.6);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    bulb.position.set(lx + 0.95, 5.35, -0.6);
    scene.add(bulb);

    const pt = new THREE.PointLight(0xfde047, 0, 18);
    pt.position.set(lx + 0.95, 5.0, -0.6);
    scene.add(pt);
    lampLights.push(pt);

    if (lx < 54) {
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 18, 4),
        new THREE.MeshBasicMaterial({ color: 0x18181b })
      );
      wire.rotation.z = Math.PI / 2;
      wire.position.set(lx + 9, 5.4, -0.6);
      scene.add(wire);
    }
  }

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
  let hemiIntensity = 0.85;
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
