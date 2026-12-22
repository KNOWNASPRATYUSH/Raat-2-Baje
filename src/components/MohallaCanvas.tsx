import React, { useEffect, useRef } from 'react';
import {
  SIDEWALK_BOTTOM,
  SIDEWALK_TOP,
  STREET_BUILDINGS,
  STREET_NPCS,
  VIEW_HEIGHT,
  WORLD_WIDTH,
  type BuildingId,
  type StreetBuilding,
  type StreetNpc,
} from '../data/world';
import type { GameState, NpcId, PlayerPosition } from '../types/game';

export type NearbyTarget =
  | { type: 'npc'; npc: StreetNpc; isQuest: boolean }
  | { type: 'building'; building: StreetBuilding }
  | null;

interface MohallaCanvasProps {
  game: GameState;
  questNpcId: NpcId | null;
  paused: boolean;
  mobileDir: { dx: number; dy: number };
  onPositionCommit: (pos: PlayerPosition) => void;
  onNearbyChange: (target: NearbyTarget) => void;
  onInteract: (target: NonNullable<NearbyTarget>) => void;
}

export const MohallaCanvas: React.FC<MohallaCanvasProps> = ({
  game,
  questNpcId,
  paused,
  mobileDir,
  onPositionCommit,
  onNearbyChange,
  onInteract,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const posRef = useRef<PlayerPosition>({ ...game.playerPos });
  const targetClickRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const walkPhaseRef = useRef(0);
  const lastNearbyKeyRef = useRef<string>('');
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

  const getNearestTarget = (x: number, y: number): NearbyTarget => {
    const g = gameRef.current;
    // Prioritize NPCs within 68px
    let bestNpc: { npc: StreetNpc; dist: number } | null = null;
    for (const npc of STREET_NPCS) {
      if (npc.isVisible && !npc.isVisible(g)) continue;
      const dist = Math.hypot(npc.x - x, npc.y - y);
      if (dist < 68 && (!bestNpc || dist < bestNpc.dist)) {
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

    // Otherwise check buildings within 95px horizontally
    let bestBld: { bld: StreetBuilding; dist: number } | null = null;
    for (const bld of STREET_BUILDINGS) {
      const dist = Math.abs(bld.x - x);
      if (dist < 95 && y < 355 && (!bestBld || dist < bestBld.dist)) {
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
        if (nearby) {
          onInteract(nearby);
        }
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
    let animId = 0;
    let lastTime = performance.now();
    let commitTimer = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        animId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        animId = requestAnimationFrame(render);
        return;
      }

      const g = gameRef.current;
      const pos = posRef.current;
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

      const speed = 210;
      const isMoving = Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05;
      if (isMoving) {
        const len = Math.hypot(dx, dy) || 1;
        pos.x = Math.max(55, Math.min(WORLD_WIDTH - 55, pos.x + (dx / len) * speed * dt));
        pos.y = Math.max(
          SIDEWALK_TOP + 8,
          Math.min(SIDEWALK_BOTTOM, pos.y + (dy / len) * speed * 0.65 * dt)
        );
        if (dx < -0.05) pos.facing = 'left';
        else if (dx > 0.05) pos.facing = 'right';
        walkPhaseRef.current += dt * 11;
      } else {
        walkPhaseRef.current = 0;
      }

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

      // === DRAW WORLD ===
      const vw = canvas.width;
      const vh = canvas.height;
      const camX = Math.max(0, Math.min(WORLD_WIDTH - vw, pos.x - vw / 2));

      drawSkyAndBackdrop(ctx, vw, vh, camX, g, now);

      ctx.save();
      ctx.translate(-camX, 0);

      // Sidewalk & Asphalt Road
      ctx.fillStyle = '#57534e';
      ctx.fillRect(0, SIDEWALK_TOP, WORLD_WIDTH, 54);
      ctx.fillStyle = '#78716c';
      ctx.fillRect(0, SIDEWALK_TOP, WORLD_WIDTH, 5);
      // Curb
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(0, SIDEWALK_TOP + 52, WORLD_WIDTH, 4);

      // Road
      ctx.fillStyle = '#292524';
      ctx.fillRect(0, SIDEWALK_TOP + 56, WORLD_WIDTH, vh - (SIDEWALK_TOP + 56));
      // Road dashed line
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 3;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.moveTo(0, SIDEWALK_TOP + 108);
      ctx.lineTo(WORLD_WIDTH, SIDEWALK_TOP + 108);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Buildings
      for (const bld of STREET_BUILDINGS) {
        drawBuilding(ctx, bld, g, now);
      }

      // Draw Streetlamps & Electric Poles
      for (let lx = 90; lx < WORLD_WIDTH; lx += 380) {
        drawStreetLamp(ctx, lx, SIDEWALK_TOP + 6, g.timeOfDay);
      }

      // Depth-sort Player & NPCs by Y
      const entities: Array<{ y: number; draw: () => void }> = [];

      for (const npc of STREET_NPCS) {
        if (npc.isVisible && !npc.isVisible(g)) continue;
        const isQuest = !g.questCompletedForAge && npc.id === questNpcRef.current;
        const isNear = nearby?.type === 'npc' && nearby.npc.id === npc.id;
        entities.push({
          y: npc.y,
          draw: () => drawNpc(ctx, npc, g, isQuest, isNear, now),
        });
      }

      entities.push({
        y: pos.y,
        draw: () => drawPlayer(ctx, pos, g, walkPhaseRef.current),
      });

      entities.sort((a, b) => a.y - b.y);
      entities.forEach((ent) => ent.draw());

      // Floating interaction prompt above nearest target
      if (nearby && !pausedRef.current) {
        const label =
          nearby.type === 'npc'
            ? `[E] ${nearby.isQuest ? '⭐ ' : ''}Talk to ${nearby.npc.name(g)}`
            : `[E] ${nearby.building.actionHint(g)}`;
        const tx = nearby.type === 'npc' ? nearby.npc.x : nearby.building.x;
        const ty = nearby.type === 'npc' ? nearby.npc.y - 78 : SIDEWALK_TOP - 28;
        drawPromptPill(ctx, tx, ty, label);
      }

      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [onInteract, onNearbyChange, onPositionCommit]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;
    const camX = Math.max(
      0,
      Math.min(WORLD_WIDTH - canvas.width, posRef.current.x - canvas.width / 2)
    );
    const worldX = clickX + camX;
    const worldY = Math.max(SIDEWALK_TOP + 8, Math.min(SIDEWALK_BOTTOM, clickY));

    // If tapped/clicked directly on nearby target, interact immediately
    const nearby = getNearestTarget(posRef.current.x, posRef.current.y);
    if (nearby) {
      const tx = nearby.type === 'npc' ? nearby.npc.x : nearby.building.x;
      if (Math.abs(worldX - tx) < 48) {
        onInteract(nearby);
        return;
      }
    }

    targetClickRef.current = { x: worldX, y: worldY };
  };

  return (
    <canvas
      ref={canvasRef}
      width={960}
      height={VIEW_HEIGHT}
      onPointerDown={handleCanvasPointerDown}
      className="w-full h-auto rounded-2xl border border-stone-800 shadow-2xl cursor-crosshair bg-stone-950 block select-none touch-none"
    />
  );
};

function drawSkyAndBackdrop(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  camX: number,
  g: GameState,
  now: number
) {
  const grad = ctx.createLinearGradient(0, 0, 0, SIDEWALK_TOP);
  if (g.timeOfDay === 'morning') {
    grad.addColorStop(0, '#1e3a5f');
    grad.addColorStop(0.6, '#3b82f6');
    grad.addColorStop(1, '#fed7aa');
  } else if (g.timeOfDay === 'afternoon') {
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(1, '#bae6fd');
  } else if (g.timeOfDay === 'evening') {
    grad.addColorStop(0, '#311042');
    grad.addColorStop(0.55, '#c2410c');
    grad.addColorStop(1, '#fbbf24');
  } else {
    grad.addColorStop(0, '#09090b');
    grad.addColorStop(1, '#1e1b4b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, vw, vh);

  // Sun or Moon
  if (g.timeOfDay === 'night') {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(vw - 120, 64, 20, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = g.timeOfDay === 'evening' ? '#fb923c' : '#fde047';
    ctx.beginPath();
    ctx.arc(vw - 140, g.timeOfDay === 'evening' ? 140 : 68, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parallax City Skyline & Overhead Water Tank
  const pX = -(camX * 0.25);
  ctx.fillStyle = g.timeOfDay === 'night' ? '#0f172a' : 'rgba(28, 25, 23, 0.22)';
  for (let i = 0; i < 14; i++) {
    const bx = pX + i * 180;
    const bh = 65 + ((i * 37) % 60);
    ctx.fillRect(bx, SIDEWALK_TOP - bh, 110, bh);
  }

  // Classic Indian Municipal Water Tank in background
  const tankX = pX + 520;
  ctx.fillStyle = g.timeOfDay === 'night' ? '#1e293b' : 'rgba(41, 37, 36, 0.35)';
  ctx.fillRect(tankX + 12, SIDEWALK_TOP - 115, 8, 115);
  ctx.fillRect(tankX + 44, SIDEWALK_TOP - 115, 8, 115);
  ctx.fillRect(tankX, SIDEWALK_TOP - 150, 64, 38);

  // Subtle floating dust / evening fireflies
  if (g.timeOfDay === 'evening' || g.timeOfDay === 'night') {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.5)';
    for (let i = 0; i < 12; i++) {
      const fx = ((i * 197 + now * 0.02) % vw + vw) % vw;
      const fy = 120 + Math.sin(now * 0.002 + i) * 40;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStreetLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeOfDay: GameState['timeOfDay']
) {
  ctx.fillStyle = '#44403c';
  ctx.fillRect(x - 3, y - 110, 6, 110);
  ctx.fillRect(x - 3, y - 110, 22, 4);
  const lit = timeOfDay === 'evening' || timeOfDay === 'night';
  ctx.fillStyle = lit ? '#fde047' : '#a8a29e';
  ctx.beginPath();
  ctx.arc(x + 17, y - 103, 5, 0, Math.PI * 2);
  ctx.fill();

  if (lit) {
    const glow = ctx.createRadialGradient(x + 17, y - 103, 2, x + 17, y - 103, 70);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x + 17, y - 103, 70, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuilding(
  ctx: CanvasRenderingContext2D,
  bld: StreetBuilding,
  g: GameState,
  now: number
) {
  const left = bld.x - bld.width / 2;
  const top = SIDEWALK_TOP;
  const id: BuildingId = bld.id;
  const nightLit = g.timeOfDay === 'night' || g.timeOfDay === 'evening';

  if (id === 'home') {
    // Apna Ghar (warm cream middle-class house)
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(left, top - 165, bld.width, 165);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(left - 6, top - 172, bld.width + 12, 10);
    // Balcony & drying clothes
    ctx.fillStyle = '#78350f';
    ctx.fillRect(left + 20, top - 88, bld.width - 40, 6);
    ctx.strokeStyle = '#78716c';
    ctx.beginPath();
    ctx.moveTo(left + 28, top - 115);
    ctx.lineTo(left + bld.width - 28, top - 115);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(left + 44, top - 115, 20, 22);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(left + 84, top - 115, 18, 24);
    // Door
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(bld.x - 22, top - 72, 44, 72);
    // Window
    ctx.fillStyle = nightLit ? '#fde047' : '#38bdf8';
    ctx.fillRect(left + 26, top - 62, 40, 34);
    // Papa's Scooter parked outside
    drawScooter(ctx, left + bld.width - 34, top + 6);
  } else if (id === 'sharma_house') {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(left, top - 175, bld.width, 175);
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(left - 4, top - 182, bld.width + 8, 10);
    // AC unit
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(left + 24, top - 140, 38, 22);
    // Door & Windows
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bld.x - 20, top - 74, 40, 74);
    ctx.fillStyle = nightLit ? '#fef08a' : '#7dd3fc';
    ctx.fillRect(left + 150, top - 135, 42, 36);
    // Sedan car parked outside
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(left + 18, top - 24, 68, 22);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(left + 32, top - 2, 8, 0, Math.PI * 2);
    ctx.arc(left + 72, top - 2, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'cricket_pitch') {
    // Compound wall with chalk stumps
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(left, top - 95, bld.width, 95);
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(left, top - 102, bld.width, 8);
    // Chalk Stumps drawn on wall
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    for (let s = -12; s <= 12; s += 12) {
      ctx.beginPath();
      ctx.moveTo(bld.x + s, top - 4);
      ctx.lineTo(bld.x + s, top - 52);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(bld.x - 16, top - 52);
    ctx.lineTo(bld.x + 16, top - 52);
    ctx.stroke();
    // Uncle Verma's window
    ctx.fillStyle = '#78350f';
    ctx.fillRect(left + 18, top - 78, 36, 32);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(left + 22, top - 74, 28, 24);
  } else if (id === 'chai_tapri') {
    // Tin roof stall
    ctx.fillStyle = '#78350f';
    ctx.fillRect(left + 14, top - 78, bld.width - 28, 78);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(left, top - 96, bld.width, 18);
    // Counter
    ctx.fillStyle = '#d97706';
    ctx.fillRect(left + 22, top - 34, bld.width - 44, 34);
    // Kettle + animated steam
    ctx.fillStyle = '#d6d3d1';
    ctx.fillRect(bld.x - 10, top - 48, 18, 14);
    const steamY = ((now * 0.03) % 18);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(bld.x - 2, top - 52 - steamY, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'kirana_cafe') {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(left, top - 140, bld.width, 140);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(left + 10, top - 135, bld.width - 20, 26);
    ctx.fillStyle = '#292524';
    ctx.fillRect(left + 20, top - 88, bld.width - 40, 88);
    // Hanging colorful chips packets
    const colors = ['#ef4444', '#22c55e', '#3b82f6', '#f59e0b'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = colors[i];
      ctx.fillRect(left + 32 + i * 32, top - 84, 14, 18);
    }
  } else if (id === 'gate') {
    const isModern = g.age >= 23;
    ctx.fillStyle = isModern ? '#1e293b' : '#991b1b';
    ctx.fillRect(left + 10, top - 165, bld.width - 20, 165);
    ctx.fillStyle = isModern ? '#38bdf8' : '#fef3c7';
    ctx.fillRect(left + 28, top - 125, bld.width - 56, 48);
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(bld.x - 32, top - 68, 64, 68);
  }

  // Signboard Label
  const title = bld.label(g);
  ctx.font = 'bold 11px Inter, sans-serif';
  const tw = ctx.measureText(title).width + 16;
  ctx.fillStyle = 'rgba(12, 10, 9, 0.85)';
  ctx.beginPath();
  ctx.roundRect(bld.x - tw / 2, top - 198, tw, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.textAlign = 'center';
  ctx.fillText(title, bld.x, top - 184);
}

function drawScooter(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#047857';
  ctx.fillRect(x - 16, y - 22, 28, 12);
  ctx.fillRect(x + 4, y - 36, 6, 18);
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(x - 10, y - 6, 6, 0, Math.PI * 2);
  ctx.arc(x + 10, y - 6, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawNpc(
  ctx: CanvasRenderingContext2D,
  npc: StreetNpc,
  g: GameState,
  isQuest: boolean,
  isNear: boolean,
  now: number
) {
  const bob = Math.sin(now * 0.004 + npc.x) * 1.5;
  drawHumanSprite(ctx, {
    x: npc.x,
    y: npc.y + bob,
    skinTone: npc.skinTone,
    hairColor: npc.hairColor,
    shirtColor: npc.shirtColor,
    pantsColor: npc.isFemale ? npc.shirtColor : '#1e293b',
    scale: 1,
    walkPhase: 0,
    facing: 'left',
    glasses: false,
    beard: false,
    isChild: false,
    isFemale: npc.isFemale,
  });

  // Nameplate
  const name = npc.name(g);
  ctx.font = 'bold 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = isNear ? '#fde047' : '#e7e5e4';
  ctx.fillText(name, npc.x, npc.y - 60);

  // Quest Marker !
  if (isQuest) {
    const pulse = Math.sin(now * 0.008) * 3;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(npc.x, npc.y - 80 + pulse, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText('!', npc.x, npc.y - 75 + pulse);
  }
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  pos: PlayerPosition,
  g: GameState,
  walkPhase: number
) {
  const isChild = g.age < 13;
  const scale = isChild ? 0.84 : 1;
  const shirtColor =
    g.avatar.outfit === 'uniform'
      ? '#f5f5f4'
      : g.avatar.outfit === 'formal'
        ? '#334155'
        : g.avatar.outfitColor;

  drawHumanSprite(ctx, {
    x: pos.x,
    y: pos.y,
    skinTone: g.avatar.skinTone,
    hairColor: g.age >= 34 ? '#57534e' : g.avatar.hairColor,
    shirtColor,
    pantsColor: g.avatar.outfit === 'uniform' ? '#44403c' : '#1e293b',
    scale,
    walkPhase,
    facing: pos.facing,
    glasses: g.avatar.glasses,
    beard: g.age >= 17 && g.avatar.facialHair !== 'none',
    isChild,
  });

  // Player Name Tag
  ctx.font = 'bold 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(`${g.firstName} (You)`, pos.x, pos.y - 62 * scale);
}

function drawHumanSprite(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    skinTone: string;
    hairColor: string;
    shirtColor: string;
    pantsColor: string;
    scale: number;
    walkPhase: number;
    facing: 'left' | 'right';
    glasses: boolean;
    beard: boolean;
    isChild: boolean;
    isFemale?: boolean;
  }
) {
  ctx.save();
  ctx.translate(opts.x, opts.y);
  ctx.scale(opts.scale, opts.scale);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const legSwing = Math.sin(opts.walkPhase) * 6;

  // Legs
  ctx.fillStyle = opts.pantsColor;
  ctx.fillRect(-7, -18 + legSwing * 0.4, 6, 18);
  ctx.fillRect(1, -18 - legSwing * 0.4, 6, 18);

  // Torso
  ctx.fillStyle = opts.shirtColor;
  ctx.beginPath();
  ctx.roundRect(-10, -38, 20, 22, 4);
  ctx.fill();

  // Head
  ctx.fillStyle = opts.skinTone;
  ctx.beginPath();
  ctx.arc(0, -48, 11, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = opts.hairColor;
  ctx.beginPath();
  ctx.arc(0, -51, 11.5, Math.PI, Math.PI * 2);
  ctx.fill();
  if (opts.isFemale) {
    ctx.fillRect(-11, -51, 4, 15);
    ctx.fillRect(7, -51, 4, 15);
  }

  // Eyes
  const eyeOffset = opts.facing === 'right' ? 3 : -3;
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(-4 + eyeOffset, -49, 2.2, 2.5);
  ctx.fillRect(2 + eyeOffset, -49, 2.2, 2.5);

  if (opts.glasses) {
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-6 + eyeOffset, -51, 5, 4.5);
    ctx.strokeRect(1 + eyeOffset, -51, 5, 4.5);
  }

  if (opts.beard) {
    ctx.fillStyle = opts.hairColor;
    ctx.fillRect(-7, -43, 14, 5);
  }

  ctx.restore();
}

function drawPromptPill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string) {
  ctx.font = 'bold 11px Inter, sans-serif';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(24, 24, 27, 0.92)';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 14, w, 24, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 2);
}
