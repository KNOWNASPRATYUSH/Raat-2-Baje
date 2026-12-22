import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  STREET_BUILDINGS,
  STREET_NPCS,
  WORLD_MAX_X,
  WORLD_MAX_Z,
  WORLD_MIN_X,
  WORLD_MIN_Z,
  type StreetBuilding,
  type StreetNpc,
} from '../data/world';
import type { GameState, NpcId, PlayerPosition } from '../types/game';
import { sound } from '../utils/sound';
import {
  makeApartmentFacadeTexture,
  makeAsphaltTexture,
  makeBrickWallTexture,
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
  onAccident: (billAmount: number) => void;
}

interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
}

interface AmbientWalker {
  rig: CharacterRig;
  x: number;
  z: number;
  axis: 'x' | 'z';
  dir: number;
  speed: number;
  min: number;
  max: number;
  phase: number;
}

interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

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
  onAccident,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const npcLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const promptRef = useRef<HTMLDivElement | null>(null);
  const radarPlayerRef = useRef<HTMLDivElement | null>(null);

  const posRef = useRef<PlayerPosition>({ ...game.playerPos });
  const targetClickRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const walkPhaseRef = useRef(0);
  const stepCooldownRef = useRef(0);
  const accidentCooldownRef = useRef(2);
  const lastNearbyKeyRef = useRef('');
  const yawRef = useRef(Math.PI * 0.5);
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
  const onAccidentRef = useRef(onAccident);

  // Sync playerPos if teleported (e.g., Hospital discharge or New Life)
  useEffect(() => {
    const dist = Math.hypot(game.playerPos.x - posRef.current.x, game.playerPos.y - posRef.current.y);
    if (dist > 15) {
      posRef.current = { ...game.playerPos };
    }
  }, [game.playerPos, game.started]);

  useEffect(() => {
    mobileDirRef.current = mobileDir;
    gameRef.current = game;
    questNpcRef.current = questNpcId;
    cameraModeRef.current = cameraMode;
    pausedRef.current = paused;
    onInteractRef.current = onInteract;
    onNearbyChangeRef.current = onNearbyChange;
    onPositionCommitRef.current = onPositionCommit;
    onAccidentRef.current = onAccident;
  }, [
    mobileDir,
    game,
    questNpcId,
    cameraMode,
    paused,
    onInteract,
    onNearbyChange,
    onPositionCommit,
    onAccident,
  ]);

  const getNearestTarget = (wx: number, wz: number): NearbyTarget => {
    const g = gameRef.current;
    let bestNpc: { npc: StreetNpc; dist: number } | null = null;
    for (const npc of STREET_NPCS) {
      if (npc.isVisible && !npc.isVisible(g)) continue;
      const dist = Math.hypot(npc.x - wx, npc.z - wz);
      if (dist < 4.5 && (!bestNpc || dist < bestNpc.dist)) {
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
      const dist = Math.hypot(bld.x - wx, bld.z + 5 - wz);
      if (dist < 7.2 && (!bestBld || dist < bestBld.dist)) {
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
    const camera = new THREE.PerspectiveCamera(64, width / height, 0.1, 240);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.shadowMap.enabled = false;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffe8cc, 0x292524, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff3d6, 1.25);
    sunLight.position.set(30, 50, 25);
    scene.add(sunLight);

    // Base Ground Terrain (190m x 160m Indian Town)
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 170),
      new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 1 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(0, -0.02, 0);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Road Network (GTA-Style Intersecting Avenues!)
    const roadTex = makeAsphaltTexture();
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92 });
    const addRoad = (w: number, d: number, x: number, z: number) => {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
      r.rotation.x = -Math.PI / 2;
      r.position.set(x, 0.01, z);
      r.receiveShadow = true;
      scene.add(r);
    };

    // 1. Main East-West Avenue (Z = 4.5)
    addRoad(180, 11, 0, 4.5);
    // 2. Upper North Campus & Hospital Avenue (Z = -30)
    addRoad(180, 10, 0, -30);
    // 3. South Market & Park Avenue (Z = 34)
    addRoad(180, 10, 0, 34);
    // 4. North-South Cross Avenue (X = 43)
    addRoad(11, 150, 43, 0);
    // 5. West Cross Street (X = -38)
    addRoad(9, 150, -38, 0);

    // Road Center Dashes
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xe7e5e4 });
    const dashGeo = new THREE.PlaneGeometry(2.4, 0.16);
    for (let dx = -84; dx <= 84; dx += 5) {
      for (const rz of [4.5, -30, 34]) {
        const d = new THREE.Mesh(dashGeo, dashMat);
        d.rotation.x = -Math.PI / 2;
        d.position.set(dx, 0.02, rz);
        scene.add(d);
      }
    }

    // Sidewalk Strips
    const sidewalkTex = makeSidewalkTexture();
    const swMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 });
    const addSidewalk = (w: number, d: number, x: number, z: number) => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), swMat);
      s.position.set(x, 0.1, z);
      s.receiveShadow = true;
      scene.add(s);
    };
    addSidewalk(180, 5.5, 0, -3.5);
    addSidewalk(180, 5.5, 0, -37.5);
    addSidewalk(180, 5.5, 0, 26.5);

    const windowMeshes: THREE.Mesh[] = [];
    const lampLights: THREE.PointLight[] = [];
    const steamParticles: THREE.Mesh[] = [];
    const colliders: ColliderBox[] = [];

    // Open Sky Gradient Dome + Clouds
    const skyUniforms = {
      topColor: { value: new THREE.Color(0x1d4ed8) },
      bottomColor: { value: new THREE.Color(0xbae6fd) },
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(165, 20, 14),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 bottomColor;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), 0.6), 0.0)), 1.0);
          }
        `,
      })
    );
    scene.add(skyDome);

    // Drifting 3D Clouds
    const clouds: THREE.Group[] = [];
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
    });
    for (let c = 0; c < 10; c++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(3.5 + p * 0.8, 7, 6), cloudMat);
        puff.scale.set(1.8, 0.55, 1.1);
        puff.position.set((p - 1) * 3.8, (p % 2) * 0.6, 0);
        cg.add(puff);
      }
      cg.position.set(-70 + c * 16, 34 + (c % 3) * 4, -40 + (c % 4) * 24);
      scene.add(cg);
      clouds.push(cg);
    }

    buildOpenWorldMohalla3D(scene, windowMeshes, lampLights, steamParticles, colliders);

    // Moving Traffic Vehicles (Auto-Rickshaw + Sedan Car)
    const autoRickshaw = createAutoRickshaw();
    autoRickshaw.position.set(-70, 0.02, 6.2);
    scene.add(autoRickshaw);

    const trafficCar = createSedanCar(0xef4444);
    trafficCar.position.set(45.5, 0.02, -60);
    trafficCar.rotation.y = Math.PI / 2;
    scene.add(trafficCar);

    // Ambient Walkers
    const walkers = createAmbientWalkers(scene);

    // Player 3D Rig
    const gInit = gameRef.current;
    const playerRig = createSculptedCharacter({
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
      scale: getAgeHeightScale(gInit.age),
      hasBackpack: gInit.age < 19,
    });
    playerRig.group.position.set(posRef.current.x, 0.2, posRef.current.y);
    scene.add(playerRig.group);

    // Key NPC Rigs
    const npcRigs = new Map<NpcId, CharacterRig>();
    for (const npc of STREET_NPCS) {
      const rig = createSculptedCharacter({
        skinTone: npc.skinTone,
        hairColor: npc.hairColor,
        shirtColor: npc.shirtColor,
        pantsColor: npc.isFemale ? npc.shirtColor : '#1e293b',
        glasses: false,
        beard: npc.id === 'papa' || npc.id === 'chaiwala',
        scale: 1.0,
        isFemale: npc.isFemale,
      });
      rig.group.position.set(npc.x, 0.2, npc.z);
      scene.add(rig.group);
      npcRigs.set(npc.id, rig);
    }

    // Raycaster + Drag Look
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15);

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
        const wx = Math.max(WORLD_MIN_X, Math.min(WORLD_MAX_X, hit.x));
        const wz = Math.max(WORLD_MIN_Z, Math.min(WORLD_MAX_Z, hit.z));
        const nearby = getNearestTarget(posRef.current.x, posRef.current.y);
        if (nearby) {
          const tx = nearby.type === 'npc' ? nearby.npc.x : nearby.building.x;
          const tz = nearby.type === 'npc' ? nearby.npc.z : nearby.building.z + 5;
          if (Math.hypot(wx - tx, wz - tz) < 4.5) {
            onInteractRef.current(nearby);
            return;
          }
        }
        targetClickRef.current = { x: wx, y: wz };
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
    let autoX = -75;
    let carZ = -65;

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const g = gameRef.current;
      const pos = posRef.current;
      const playerScale = getAgeHeightScale(g.age);
      playerRig.group.scale.setScalar(playerScale);

      if (g.timeOfDay !== lastTimeOfDay) {
        lastTimeOfDay = g.timeOfDay;
        applyTimeLighting(
          scene,
          skyUniforms,
          hemiLight,
          sunLight,
          windowMeshes,
          lampLights,
          g.timeOfDay
        );
      }

      // Drift Clouds
      for (const cl of clouds) {
        cl.position.x += dt * 0.9;
        if (cl.position.x > 100) cl.position.x = -100;
      }

      if (accidentCooldownRef.current > 0) {
        accidentCooldownRef.current -= dt;
      }

      // Chai Steam
      for (let i = 0; i < steamParticles.length; i++) {
        const p = steamParticles[i];
        p.position.y = 1.65 + (((now * 0.0012 + i * 0.33) % 1) * 1.1);
        p.scale.setScalar(0.7 + ((now * 0.001 + i * 0.33) % 1) * 0.8);
      }

      // Moving Traffic (pause when modals open)
      if (!pausedRef.current) {
        autoX += dt * 8.5;
        if (autoX > 88) autoX = -88;
        autoRickshaw.position.x = autoX;

        carZ += dt * 11.5;
        if (carZ > 75) carZ = -75;
        trafficCar.position.z = carZ;

        // Traffic Accident Collision Check!
        if (accidentCooldownRef.current <= 0) {
          const hitAuto = Math.hypot(pos.x - autoX, pos.y - 6.2) < 1.85;
          const hitCar = Math.hypot(pos.x - 45.5, pos.y - carZ) < 2.1;
          if (hitAuto || hitCar) {
            accidentCooldownRef.current = 5.0;
            targetClickRef.current = null;
            sound.playBatHit(false);
            const bill = g.age < 16 ? 850 : g.age < 24 ? 1800 : 3200;
            onAccidentRef.current(bill);
          }
        }
      }

      // Ambient Walkers
      for (const w of walkers) {
        w.x += w.axis === 'x' ? w.dir * w.speed * dt : 0;
        w.z += w.axis === 'z' ? w.dir * w.speed * dt : 0;
        const val = w.axis === 'x' ? w.x : w.z;
        if (val > w.max) {
          if (w.axis === 'x') w.x = w.max;
          else w.z = w.max;
          w.dir = -1;
        } else if (val < w.min) {
          if (w.axis === 'x') w.x = w.min;
          else w.z = w.min;
          w.dir = 1;
        }
        w.phase += dt * 8;
        const sw = Math.sin(w.phase) * 0.5;
        w.rig.group.position.set(w.x, 0.2, w.z);
        w.rig.group.rotation.y =
          w.axis === 'x' ? (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : w.dir > 0 ? 0 : Math.PI;
        w.rig.leftLeg.rotation.x = sw;
        w.rig.rightLeg.rotation.x = -sw;
        w.rig.leftArm.rotation.x = -sw * 0.7;
        w.rig.rightArm.rotation.x = sw * 0.7;
      }

      // Player Movement (meters/sec)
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

      let moveX = 0;
      let moveZ = 0;
      if (forwardInput !== 0 || strafeInput !== 0) {
        targetClickRef.current = null;
        const sinY = Math.sin(yawRef.current);
        const cosY = Math.cos(yawRef.current);
        // Right vector in Three.js (Y-up) is F x Up = (-cosY, 0, sinY)
        moveX = sinY * forwardInput - cosY * strafeInput;
        moveZ = cosY * forwardInput + sinY * strafeInput;
      } else if (targetClickRef.current && !pausedRef.current) {
        const tx = targetClickRef.current.x - pos.x;
        const tz = targetClickRef.current.y - pos.y;
        const dist = Math.hypot(tx, tz);
        if (dist > 0.4) {
          moveX = tx / dist;
          moveZ = tz / dist;
        } else {
          targetClickRef.current = null;
        }
      }

      const hasCycle = (g.ownedItems ?? []).includes('hero_cycle');
      const speed = hasCycle ? 18.5 : 13.5;
      const isMoving = Math.abs(moveX) > 0.02 || Math.abs(moveZ) > 0.02;

      if (isMoving) {
        const len = Math.hypot(moveX, moveZ) || 1;
        const nx = moveX / len;
        const nz = moveZ / len;
        const r = 0.55;
        const tryX = Math.max(WORLD_MIN_X, Math.min(WORLD_MAX_X, pos.x + nx * speed * dt));
        let blockedX = false;
        for (const c of colliders) {
          if (tryX + r > c.minX && tryX - r < c.maxX && pos.y + r > c.minZ && pos.y - r < c.maxZ) {
            blockedX = true;
            break;
          }
        }
        if (!blockedX) pos.x = tryX;

        const tryZ = Math.max(WORLD_MIN_Z, Math.min(WORLD_MAX_Z, pos.y + nz * speed * dt));
        let blockedZ = false;
        for (const c of colliders) {
          if (pos.x + r > c.minX && pos.x - r < c.maxX && tryZ + r > c.minZ && tryZ - r < c.maxZ) {
            blockedZ = true;
            break;
          }
        }
        if (!blockedZ) pos.y = tryZ;

        walkPhaseRef.current += dt * 11;

        stepCooldownRef.current -= dt;
        if (stepCooldownRef.current <= 0) {
          stepCooldownRef.current = 0.3;
          sound.playStep();
        }
      } else {
        walkPhaseRef.current = 0;
      }

      const onSidewalk =
        (pos.y > -6.3 && pos.y < -0.7) ||
        (pos.y > -40.3 && pos.y < -34.7) ||
        (pos.y > 23.7 && pos.y < 29.3);
      const groundY = onSidewalk ? 0.2 : 0.02;
      playerRig.group.position.set(pos.x, groundY, pos.y);

      const isPov = cameraModeRef.current === 'pov';
      playerRig.group.visible = !isPov;
      if (!isPov && isMoving) {
        playerRig.group.rotation.y = Math.atan2(moveX, moveZ);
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
          rig.group.position.y = 0.2 + Math.sin(now * 0.003 + npc.x) * 0.02;
          rig.group.lookAt(pos.x, 0.2, pos.y);
        }
      }

      const sinY = Math.sin(yawRef.current);
      const cosY = Math.cos(yawRef.current);
      if (isPov) {
        const headBob = isMoving ? Math.sin(walkPhaseRef.current * 2) * 0.035 : 0;
        const eyeY = groundY + 1.66 * playerScale + headBob;
        camera.position.set(pos.x, eyeY, pos.y);
        lookTarget.set(
          pos.x + sinY * 10,
          eyeY + Math.sin(pitchRef.current) * 10,
          pos.y + cosY * 10
        );
        camera.lookAt(lookTarget);
      } else {
        const camDist = 8.2;
        camPos.set(
          pos.x - sinY * camDist,
          groundY + 3.6 * playerScale - pitchRef.current * 2.5,
          pos.y - cosY * camDist
        );
        camera.position.lerp(camPos, 0.16);
        lookTarget.set(pos.x + sinY * 2, groundY + 1.45 * playerScale, pos.y + cosY * 2);
        camera.lookAt(lookTarget);
      }

      renderer.render(scene, camera);

      commitTimer += dt;
      if (commitTimer > 0.7 && isMoving) {
        commitTimer = 0;
        onPositionCommitRef.current({ ...pos });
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
        onNearbyChangeRef.current(nearby);
      }

      // Update Mini-Map Radar Player Dot directly via DOM
      const rEl = radarPlayerRef.current;
      if (rEl) {
        const rx = ((pos.x - WORLD_MIN_X) / (WORLD_MAX_X - WORLD_MIN_X)) * 100;
        const rz = ((pos.y - WORLD_MIN_Z) / (WORLD_MAX_Z - WORLD_MIN_Z)) * 100;
        rEl.style.left = `${rx}%`;
        rEl.style.top = `${rz}%`;
      }

      // Direct-DOM NPC Labels
      const cw = renderer.domElement.clientWidth;
      const ch = renderer.domElement.clientHeight;
      for (const npc of STREET_NPCS) {
        const el = npcLabelRefs.current[npc.id];
        if (!el) continue;
        if (npc.isVisible && !npc.isVisible(g)) {
          el.style.display = 'none';
          continue;
        }
        projVec.set(npc.x, 2.3, npc.z).project(camera);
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
          const tx = nearby.type === 'npc' ? nearby.npc.x : nearby.building.x;
          const tz = nearby.type === 'npc' ? nearby.npc.z : nearby.building.z + 4;
          const ty = nearby.type === 'npc' ? 2.85 : 3.6;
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

      {/* GTA-Style Corner Mini-Map Radar (Desktop / Tablet) */}
      <div className="hidden sm:block absolute bottom-4 right-4 z-20 w-36 h-32 rounded-2xl bg-stone-950/85 backdrop-blur-md border-2 border-stone-700/90 shadow-2xl overflow-hidden pointer-events-none">
        {/* Mini Road Lines */}
        <div className="absolute inset-x-0 top-[53%] h-1.5 bg-stone-700/80" />
        <div className="absolute inset-x-0 top-[28%] h-1 bg-stone-700/70" />
        <div className="absolute inset-x-0 top-[74%] h-1 bg-stone-700/70" />
        <div className="absolute inset-y-0 left-[75%] w-1.5 bg-stone-700/80" />
        <div className="absolute inset-y-0 left-[27%] w-1 bg-stone-700/70" />

        {/* Building Blips */}
        {STREET_BUILDINGS.map((b) => {
          const bx = ((b.x - WORLD_MIN_X) / (WORLD_MAX_X - WORLD_MIN_X)) * 100;
          const bz = ((b.z - WORLD_MIN_Z) / (WORLD_MAX_Z - WORLD_MIN_Z)) * 100;
          return (
            <span
              key={b.id}
              style={{ left: `${bx}%`, top: `${bz}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded text-[8px] font-black flex items-center justify-center ${
                b.id === 'hospital'
                  ? 'bg-rose-500 text-white'
                  : b.id === 'home'
                    ? 'bg-amber-400 text-stone-950'
                    : 'bg-stone-800 text-stone-200 border border-stone-600'
              }`}
            >
              {b.mapCode}
            </span>
          );
        })}

        {/* Player Dot */}
        <div
          ref={radarPlayerRef}
          style={{ left: '20%', top: '48%' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white shadow"
        />
      </div>

      {/* Direct-DOM Projected Labels */}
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

function createSculptedCharacter(opts: {
  skinTone: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  glasses: boolean;
  beard: boolean;
  scale: number;
  isFemale?: boolean;
  hasBackpack?: boolean;
}): CharacterRig {
  const group = new THREE.Group();
  group.scale.setScalar(opts.scale);

  // Fast baked ground shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 12),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  group.add(shadowDisc);

  const skinMat = new THREE.MeshLambertMaterial({ color: opts.skinTone });
  const pantsMat = new THREE.MeshLambertMaterial({ color: opts.pantsColor });
  const shirtMat = new THREE.MeshLambertMaterial({ color: opts.shirtColor });
  const shoeMat = new THREE.MeshLambertMaterial({ color: 0x18181b });

  // Legs with pivot at hip
  const makeLeg = (x: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(x, 0.74, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.72, 8), pantsMat);
    thigh.position.set(0, -0.36, 0);
    thigh.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.28), shoeMat);
    shoe.position.set(0, -0.69, 0.05);
    legGroup.add(thigh, shoe);
    group.add(legGroup);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);

  // Torso + Shoulders + Neck
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.72, 10), shirtMat);
  torso.position.set(0, 1.1, 0);
  torso.scale.set(1.15, 1, 0.72);
  torso.castShadow = true;
  group.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.16, 8), skinMat);
  neck.position.set(0, 1.5, 0);
  group.add(neck);

  if (opts.hasBackpack) {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.44, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.8 })
    );
    bag.position.set(0, 1.14, -0.22);
    group.add(bag);
  }

  // Arms with pivot at shoulder
  const makeArm = (x: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(x, 1.4, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.24, 8), shirtMat);
    sleeve.position.set(0, -0.1, 0);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.42, 8), skinMat);
    forearm.position.set(0, -0.4, 0);
    forearm.castShadow = true;
    armGroup.add(sleeve, forearm);
    group.add(armGroup);
    return armGroup;
  };
  const leftArm = makeArm(-0.32);
  const rightArm = makeArm(0.32);

  // Rounded Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), skinMat);
  head.position.set(0, 1.72, 0);
  head.scale.set(0.92, 1.05, 0.96);
  head.castShadow = true;
  group.add(head);

  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.9 });
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.225, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.set(0, 1.75, -0.01);
  group.add(hair);

  if (opts.isFemale) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), hairMat);
    bun.position.set(0, 1.72, -0.22);
    group.add(bun);

    const pallu = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.72, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.8 })
    );
    pallu.scale.set(0.32, 1, 1);
    pallu.position.set(0.12, 1.1, 0);
    group.add(pallu);
  }

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
  lEye.position.set(-0.08, 1.74, 0.19);
  const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
  rEye.position.set(0.08, 1.74, 0.19);
  group.add(lEye, rEye);

  if (opts.glasses) {
    const gMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.03), gMat);
    bridge.position.set(0, 1.75, 0.21);
    group.add(bridge);
  }

  if (opts.beard) {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 8, 6, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45),
      hairMat
    );
    beard.position.set(0, 1.66, 0.03);
    group.add(beard);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

function createAutoRickshaw(): THREE.Group {
  const auto = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  const green = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  const black = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 1.4), green);
  base.position.set(0, 0.65, 0);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.95, 1.35), yellow);
  hood.position.set(-0.1, 1.5, 0);
  const frontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.72, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.7 })
  );
  frontGlass.position.set(1.2, 1.45, 0);

  const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), black);
  w1.rotation.x = Math.PI / 2;
  w1.position.set(-0.9, 0.28, 0.68);
  const w2 = w1.clone();
  w2.position.set(-0.9, 0.28, -0.68);
  const w3 = w1.clone();
  w3.position.set(1.05, 0.28, 0);

  auto.add(base, hood, frontGlass, w1, w2, w3);
  return auto;
}

function createSedanCar(colorHex: number): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: colorHex });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const bumperMat = new THREE.MeshLambertMaterial({ color: 0x27272a });
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
  const rimMat = new THREE.MeshLambertMaterial({ color: 0xd4d4d8 });

  // Lower chassis + hood + trunk
  const lower = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.72, 1.82), bodyMat);
  lower.position.set(0, 0.62, 0);
  car.add(lower);

  // Front & rear bumpers
  const fBump = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 1.88), bumperMat);
  fBump.position.set(2.05, 0.42, 0);
  const rBump = fBump.clone();
  rBump.position.set(-2.05, 0.42, 0);
  car.add(fBump, rBump);

  // Cabin + tinted windows
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.64, 1.56), bodyMat);
  cabin.position.set(-0.15, 1.28, 0);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 1.6), glassMat);
  glass.position.set(-0.15, 1.26, 0);
  car.add(cabin, glass);

  // Headlights & Taillights
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  for (const lz of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.32), headMat);
    hl.position.set(2.04, 0.72, lz);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.32), tailMat);
    tl.position.set(-2.04, 0.72, lz);
    car.add(hl, tl);
  }

  // 4 Wheels with silver rims
  const wheelPositions: Array<[number, number]> = [
    [1.25, 0.88],
    [1.25, -0.88],
    [-1.25, 0.88],
    [-1.25, -0.88],
  ];
  for (const [wx, wz] of wheelPositions) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(wx, 0.34, wz);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 8), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(wx, 0.34, wz);
    car.add(tire, rim);
  }

  return car;
}

function createAmbientWalkers(scene: THREE.Scene): AmbientWalker[] {
  const specs: Array<{
    x: number;
    z: number;
    axis: 'x' | 'z';
    dir: number;
    speed: number;
    min: number;
    max: number;
    shirt: string;
    skin: string;
    female: boolean;
  }> = [
    { x: -35, z: -2.2, axis: 'x', dir: 1, speed: 1.5, min: -70, max: 70, shirt: '#db2777', skin: '#c68b65', female: true },
    { x: 10, z: -3.4, axis: 'x', dir: -1, speed: 1.3, min: -70, max: 70, shirt: '#0284c7', skin: '#d9a07e', female: false },
    { x: 28, z: -36.5, axis: 'x', dir: 1, speed: 1.6, min: -60, max: 70, shirt: '#eab308', skin: '#9c6343', female: false },
    { x: -12, z: 26.5, axis: 'x', dir: 1, speed: 1.2, min: -70, max: 70, shirt: '#16a34a', skin: '#e0ac8b', female: true },
    { x: 37.5, z: -15, axis: 'z', dir: 1, speed: 1.4, min: -55, max: 55, shirt: '#7c3aed', skin: '#c68b65', female: false },
  ];

  return specs.map((sp) => {
    const rig = createSculptedCharacter({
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
      axis: sp.axis,
      dir: sp.dir,
      speed: sp.speed,
      min: sp.min,
      max: sp.max,
      phase: Math.random() * 6,
    };
  });
}

function buildOpenWorldMohalla3D(
  scene: THREE.Scene,
  windowMeshes: THREE.Mesh[],
  lampLights: THREE.PointLight[],
  steamParticles: THREE.Mesh[],
  colliders: ColliderBox[]
) {
  const addSolidBox = (
    w: number,
    h: number,
    d: number,
    color: number,
    x: number,
    y: number,
    z: number,
    solid = true,
    tex?: THREE.CanvasTexture
  ) => {
    const mat = tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    scene.add(m);
    if (solid) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
    }
    return m;
  };

  const addBox = (
    w: number,
    h: number,
    d: number,
    color: number,
    x: number,
    y: number,
    z: number
  ) => addSolidBox(w, h, d, color, x, y, z, false);

  const brickTex = makeBrickWallTexture();
  const homeTex = makeApartmentFacadeTexture('#fef3c7', '#b45309', 2, 3);
  const sharmaTex = makeApartmentFacadeTexture('#e0f2fe', '#0369a1', 2, 3);
  const hospitalTex = makeApartmentFacadeTexture('#f8fafc', '#0284c7', 3, 4);
  const aptTextures = [
    makeApartmentFacadeTexture('#e7e5e4', '#78716c', 4, 3),
    makeApartmentFacadeTexture('#fde68a', '#b45309', 4, 3),
    makeApartmentFacadeTexture('#cbd5e1', '#475569', 5, 4),
    makeApartmentFacadeTexture('#fecdd3', '#be123c', 4, 3),
  ];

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

  // 1. Apna Ghar (-56, -10.5)
  addSolidBox(11, 6.4, 6.5, 0xfef3c7, -56, 3.2, -10.5, true, homeTex);
  addBox(11.5, 0.4, 7, 0xb45309, -56, 6.6, -10.5);
  addBox(6.5, 0.25, 1.6, 0x78350f, -56, 3.2, -6.5);
  addBox(1.8, 3.0, 0.2, 0x7c2d12, -56, 1.6, -7.2);
  addSign('अपना घर • APNA GHAR', 'MISHRA NIWAS', '#7c2d12', '#fef3c7', -56, 5.2, -7.15, 5.0, 1.3);
  const hw = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x000000 })
  );
  hw.position.set(-59, 2.2, -7.2);
  scene.add(hw);
  windowMeshes.push(hw);
  addSolidBox(1.4, 0.5, 0.55, 0x047857, -52.5, 0.65, -6.2, true);
  addBox(0.55, 1.4, 0.55, 0xdc2626, -61.5, 0.8, -5.8);

  // 2. Sharma-ji Ka Ghar (-28, -10.5)
  addSolidBox(10, 7.0, 6.5, 0xe0f2fe, -28, 3.5, -10.5, true, sharmaTex);
  addBox(10.5, 0.4, 7, 0x0369a1, -28, 7.2, -10.5);
  addSign('SHARMA VILLA', '99%ile CLUB', '#0369a1', '#ffffff', -28, 5.5, -7.15, 4.8, 1.3);
  const parkedCar = createSedanCar(0x1d4ed8);
  parkedCar.position.set(-28, 0.02, -5.5);
  scene.add(parkedCar);
  colliders.push({ minX: -30.1, maxX: -25.9, minZ: -6.5, maxZ: -4.5 });

  // 3. Gali Cricket Pitch (0, -9)
  addSolidBox(10, 3.5, 0.6, 0xd6d3d1, 0, 1.75, -9, true, brickTex);
  addSign('GALI CRICKET PITCH', 'WINDOW BREAK = ₹50 FINE', '#3f3f46', '#fde047', 0, 2.7, -8.65, 4.6, 1.0);
  for (let s = -0.35; s <= 0.35; s += 0.35) {
    addBox(0.08, 1.3, 0.08, 0xffffff, s, 0.85, -8.1);
  }
  addBox(0.85, 0.06, 0.08, 0xffffff, 0, 1.52, -8.1);

  // 4. Raju Chai Tapri (24, -9)
  addBox(6.8, 0.22, 4.2, 0xb45309, 24, 3.5, -9.2);
  addSolidBox(6.2, 1.2, 2.2, 0xd97706, 24, 0.7, -8.8, true);
  addSign('राजू चाय टपरी • CHAI', 'ADRAK CHAI ₹10', '#92400e', '#fef08a', 24, 4.1, -7.1, 4.8, 1.2);
  addBox(0.55, 0.45, 0.55, 0xef4444, 22.4, 0.42, -6.5);
  addBox(0.55, 0.45, 0.55, 0x3b82f6, 25.6, 0.42, -6.5);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    sp.position.set(24 + (i - 1) * 0.12, 1.8 + i * 0.3, -8.5);
    scene.add(sp);
    steamParticles.push(sp);
  }

  // 5. Gupta Kirana & Cyber Cafe (62, -10.5)
  addSolidBox(9.5, 5.6, 6, 0xfef08a, 62, 2.8, -10.5, true, homeTex);
  addBox(9.8, 0.9, 1.5, 0xdc2626, 62, 4.6, -7.0);
  addSign('गुप्ता किराना & CYBER CAFE', 'HISAAB • MARKET • JOBS', '#b91c1c', '#ffffff', 62, 5.9, -7.35, 5.8, 1.4);

  // 6. School / Coaching / Metro Gate (-18, -44.5)
  addSolidBox(12, 6.8, 6, 0x991b1b, -18, 3.4, -44.5, true, brickTex);
  addBox(3.2, 3.6, 0.3, 0x0c0a09, -18, 1.9, -41.4);
  addSign('VIDYALAYA / METRO GATE', 'STUDY • WORK • GRIND', '#1e293b', '#38bdf8', -18, 5.6, -41.3, 6.0, 1.5);

  // 7. City Civil Hospital (64, -44.5)
  addSolidBox(14, 8.2, 7.5, 0xf8fafc, 64, 4.1, -44.5, true, hospitalTex);
  addBox(14.5, 0.5, 8, 0x0284c7, 64, 8.4, -44.5);
  addSign('CITY CIVIL HOSPITAL', '24x7 EMERGENCY • +', '#ffffff', '#dc2626', 64, 6.2, -40.6, 6.4, 1.6);
  addBox(2.4, 0.65, 0.4, 0xdc2626, 64, 9.6, -41.0);
  addBox(0.65, 2.4, 0.4, 0xdc2626, 64, 9.6, -41.0);
  const amb = createSedanCar(0xffffff);
  amb.position.set(54, 0.02, -39);
  scene.add(amb);
  colliders.push({ minX: 51.9, maxX: 56.1, minZ: -40.0, maxZ: -38.0 });

  // Realistic Textured Indian Apartment Complexes with Rooftop Sintex Tanks!
  for (let bx = -78; bx <= 78; bx += 26) {
    const texA = aptTextures[Math.abs(bx) % 4];
    const texB = aptTextures[(Math.abs(bx) + 1) % 4];
    const hA = 12 + ((Math.abs(bx) * 3) % 7);
    const hB = 10 + ((Math.abs(bx) * 5) % 6);
    addSolidBox(12, hA, 10, 0xffffff, bx, hA / 2, -62, true, texA);
    addBox(12.4, 0.5, 10.4, 0x57534e, bx, hA + 0.25, -62); // Roof parapet
    addBox(1.4, 1.5, 1.4, 0x18181b, bx - 3, hA + 1.0, -62); // Black Sintex tank!

    addSolidBox(11, hB, 9, 0xffffff, bx + 8, hB / 2, 48, true, texB);
    addBox(11.4, 0.5, 9.4, 0x57534e, bx + 8, hB + 0.25, 48);
    addBox(1.4, 1.5, 1.4, 0x0284c7, bx + 10, hB + 1.0, 48);
  }

  for (let lx = -72; lx <= 72; lx += 24) {
    for (const lz of [-0.6, -34.5]) {
      addBox(0.22, 5.6, 0.22, 0x44403c, lx, 2.8, lz);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      bulb.position.set(lx + 0.6, 5.4, lz);
      scene.add(bulb);

      const pt = new THREE.PointLight(0xfde047, 0, 20);
      pt.position.set(lx + 0.6, 5.0, lz);
      scene.add(pt);
      lampLights.push(pt);
    }
  }

  for (let tx = -75; tx <= 75; tx += 25) {
    for (const tz of [-17, 18, 39]) {
      addBox(0.5, 2.8, 0.5, 0x573b26, tx, 1.4, tz);
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.2, 0),
        new THREE.MeshLambertMaterial({ color: 0x15803d })
      );
      crown.position.set(tx, 3.8, tz);
      scene.add(crown);
    }
  }
}

function applyTimeLighting(
  scene: THREE.Scene,
  skyUniforms: { topColor: { value: THREE.Color }; bottomColor: { value: THREE.Color } },
  hemi: THREE.HemisphereLight,
  sun: THREE.DirectionalLight,
  windows: THREE.Mesh[],
  lamps: THREE.PointLight[],
  timeOfDay: GameState['timeOfDay']
) {
  let topHex = 0x1d4ed8;
  let botHex = 0xbae6fd;
  let sunIntensity = 1.3;
  let sunColor = 0xfff3d6;
  let hemiIntensity = 0.9;
  let lampIntensity = 0;
  let winEmissive = 0x000000;

  if (timeOfDay === 'morning') {
    topHex = 0x2563eb;
    botHex = 0xfde68a;
    sunColor = 0xfef08a;
    sunIntensity = 1.25;
  } else if (timeOfDay === 'afternoon') {
    topHex = 0x0284c7;
    botHex = 0xe0f2fe;
    sunColor = 0xffffff;
    sunIntensity = 1.45;
  } else if (timeOfDay === 'evening') {
    topHex = 0x4c1d95;
    botHex = 0xf97316;
    sunColor = 0xfb923c;
    sunIntensity = 0.95;
    hemiIntensity = 0.55;
    lampIntensity = 2.5;
    winEmissive = 0xfde047;
  } else {
    topHex = 0x020617;
    botHex = 0x1e1b4b;
    sunColor = 0x93c5fd;
    sunIntensity = 0.35;
    hemiIntensity = 0.35;
    lampIntensity = 4.5;
    winEmissive = 0xfef08a;
  }

  skyUniforms.topColor.value.setHex(topHex);
  skyUniforms.bottomColor.value.setHex(botHex);
  scene.fog = new THREE.Fog(botHex, 42, 130);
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
