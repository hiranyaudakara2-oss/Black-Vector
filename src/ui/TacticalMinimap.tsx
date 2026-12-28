import React, { useEffect, useRef } from 'react';
import { Minus, Plus, Radio } from 'lucide-react';
import { MinimapSnapshot } from '../systems/types';

export function TacticalMinimap({
  data,
  zoomMeters,
  radarScanActive,
  radarScanLeft,
  radarScanCooldown,
  onZoomIn,
  onZoomOut,
  onRadarScan,
}: {
  data: MinimapSnapshot;
  zoomMeters: number;
  radarScanActive: boolean;
  radarScanLeft: number;
  radarScanCooldown: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRadarScan: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 176;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 4;
    const scale = radius / zoomMeters;

    ctx.clearRect(0, 0, size, size);

    // Circular clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Dark tactical radar backing
    ctx.fillStyle = 'rgba(10, 14, 14, 0.9)';
    ctx.fillRect(0, 0, size, size);

    // Concentric distance rings
    ctx.strokeStyle = 'rgba(141, 196, 106, 0.14)';
    ctx.lineWidth = 1;
    [0.33, 0.66].forEach((f) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Subtle cross hairlines
    ctx.beginPath();
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.stroke();

    // Expanding radar scan wave when active
    if (data.radarScanProgress > 0) {
      const scanR = data.radarScanProgress * radius;
      ctx.beginPath();
      ctx.arc(cx, cy, scanR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(110, 224, 160, ${(1 - data.radarScanProgress) * 0.75})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Rotate world into player-up frame
    const cosY = Math.cos(data.playerYaw);
    const sinY = Math.sin(data.playerYaw);
    const toLocal = (wx: number, wz: number): [number, number] => {
      const dx = wx - data.playerX;
      const dz = wz - data.playerZ;
      const lx = dx * cosY - dz * sinY;
      const ly = dx * sinY + dz * cosY;
      return [cx + lx * scale, cy + ly * scale];
    };

    // Draw world transform block for rotated shapes (bounds, roads, buildings)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(data.playerYaw);
    ctx.scale(scale, scale);
    ctx.translate(-data.playerX, -data.playerZ);

    // Terrain boundary box
    const b = data.bounds;
    ctx.strokeStyle = 'rgba(226, 164, 66, 0.38)';
    ctx.lineWidth = 1.4 / scale;
    ctx.strokeRect(-b, -b, b * 2, b * 2);

    // Roads & pathways
    for (let i = 0; i < data.roads.length; i++) {
      const rd = data.roads[i];
      ctx.save();
      ctx.translate(rd.x, rd.z);
      ctx.rotate(-rd.rotY);
      ctx.fillStyle =
        rd.kind === 'dirt'
          ? 'rgba(130, 108, 76, 0.42)'
          : rd.kind === 'bridge'
            ? 'rgba(116, 128, 134, 0.58)'
            : 'rgba(84, 92, 96, 0.52)';
      ctx.fillRect(-rd.w / 2, -rd.l / 2, rd.w, rd.l);
      ctx.restore();
    }

    // Real 3D buildings, enterable structures, containers & vehicles
    for (let i = 0; i < data.buildings.length; i++) {
      const bl = data.buildings[i];
      ctx.save();
      ctx.translate(bl.x, bl.z);
      ctx.rotate(-bl.rotY);
      if (bl.kind === 'enterable') {
        ctx.fillStyle = 'rgba(118, 148, 124, 0.45)';
        ctx.strokeStyle = 'rgba(160, 212, 162, 0.72)';
        ctx.lineWidth = 1.0 / scale;
        ctx.fillRect(-bl.w / 2, -bl.d / 2, bl.w, bl.d);
        ctx.strokeRect(-bl.w / 2, -bl.d / 2, bl.w, bl.d);
      } else if (bl.kind === 'building') {
        ctx.fillStyle = 'rgba(105, 114, 116, 0.55)';
        ctx.fillRect(-bl.w / 2, -bl.d / 2, bl.w, bl.d);
      } else if (bl.kind === 'vehicle') {
        ctx.fillStyle = 'rgba(182, 152, 96, 0.52)';
        ctx.fillRect(-bl.w / 2, -bl.d / 2, bl.w, bl.d);
      } else {
        ctx.fillStyle = 'rgba(92, 108, 118, 0.48)';
        ctx.fillRect(-bl.w / 2, -bl.d / 2, bl.w, bl.d);
      }
      ctx.restore();
    }

    ctx.restore(); // end world transform

    // Player vision cone (120°)
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius * 0.46, -Math.PI / 2 - Math.PI / 4, -Math.PI / 2 + Math.PI / 4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(141, 196, 106, 0.08)';
    ctx.fill();

    // Nearby revealed pickups & mission intel
    for (let i = 0; i < data.pickups.length; i++) {
      const pk = data.pickups[i];
      const [px, py] = toLocal(pk.x, pk.z);
      if (Math.hypot(px - cx, py - cy) > radius - 5) continue;
      if (pk.kind === 'intel') {
        ctx.fillStyle = '#45c4f9';
        ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
      } else if (pk.kind === 'medkit') {
        ctx.fillStyle = '#5ee083';
        ctx.fillRect(px - 1.2, py - 3.2, 2.4, 6.4);
        ctx.fillRect(px - 3.2, py - 1.2, 6.4, 2.4);
      } else if (pk.kind === 'grenade') {
        ctx.fillStyle = '#f08a46';
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (pk.kind === 'armor') {
        ctx.fillStyle = '#5ab2e8';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#f0ba46';
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }
    }

    // Active thrown grenades
    for (let i = 0; i < data.grenades.length; i++) {
      const g = data.grenades[i];
      const [gx, gy] = toLocal(g.x, g.z);
      if (Math.hypot(gx - cx, gy - cy) > radius - 5) continue;
      ctx.fillStyle = '#ff6f3c';
      ctx.beginPath();
      ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Deployment Waypoint (prior to Operation Activation)
    if (data.deployment && !data.deployment.reached) {
      let [dx, dy] = toLocal(data.deployment.x, data.deployment.z);
      const distPx = Math.hypot(dx - cx, dy - cy);
      if (distPx > radius - 10) {
        const ang = Math.atan2(dy - cy, dx - cx);
        dx = cx + Math.cos(ang) * (radius - 10);
        dy = cy + Math.sin(ang) * (radius - 10);
      }
      ctx.fillStyle = '#45c4f9';
      ctx.beginPath();
      ctx.moveTo(dx, dy - 6.5);
      ctx.lineTo(dx + 6, dy);
      ctx.lineTo(dx, dy + 6.5);
      ctx.lineTo(dx - 6, dy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Objectives & friendly rescue target (clamped to rim if off-radar)
    for (let i = 0; i < data.objectives.length; i++) {
      const o = data.objectives[i];
      if (o.completed) continue;
      let [ox, oy] = toLocal(o.x, o.z);
      const distPx = Math.hypot(ox - cx, oy - cy);
      if (distPx > radius - 9) {
        const ang = Math.atan2(oy - cy, ox - cx);
        ox = cx + Math.cos(ang) * (radius - 9);
        oy = cy + Math.sin(ang) * (radius - 9);
      }
      if (o.type === 'extract') {
        ctx.fillStyle = o.active ? '#8dc46a' : 'rgba(141, 196, 106, 0.4)';
        ctx.beginPath();
        ctx.moveTo(ox, oy - 5.5);
        ctx.lineTo(ox + 5, oy);
        ctx.lineTo(ox, oy + 5.5);
        ctx.lineTo(ox - 5, oy);
        ctx.closePath();
        ctx.fill();
      } else if (o.type === 'rescue') {
        ctx.fillStyle = '#5ab8e8';
        ctx.beginPath();
        ctx.arc(ox, oy, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = o.active ? '#f0ba46' : 'rgba(240, 186, 70, 0.45)';
        ctx.beginPath();
        ctx.arc(ox, oy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0e1212';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Enemies (STRICT visibility-filtered list from engine)
    for (let i = 0; i < data.enemies.length; i++) {
      const en = data.enemies[i];
      const [ex, ey] = toLocal(en.x, en.z);
      if (Math.hypot(ex - cx, ey - cy) > radius - 5) continue;
      const r = en.isBoss ? 5.2 : 3.6;
      ctx.fillStyle =
        en.state === 'spotted'
          ? '#eb4b42'
          : en.state === 'reported'
            ? '#f09e38'
            : '#f2cf5b';
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
      if (en.isBoss) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Player center chevron (always facing UP)
    ctx.fillStyle = '#e7ebe6';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6.5);
    ctx.lineTo(cx + 4.8, cy + 4.5);
    ctx.lineTo(cx, cy + 1.8);
    ctx.lineTo(cx - 4.8, cy + 4.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore(); // end clip

    // Outer tactical rim border
    ctx.strokeStyle = radarScanActive ? 'rgba(110, 224, 160, 0.7)' : 'rgba(154, 168, 152, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating North indicator pill on outer rim
    const nX = cx + Math.sin(data.playerYaw) * (radius - 2);
    const nY = cy - Math.cos(data.playerYaw) * (radius - 2);
    ctx.fillStyle = '#111616';
    ctx.beginPath();
    ctx.arc(nX, nY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2a442';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#e2a442';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', nX, nY + 0.5);

    ctx.restore();
  }, [data, zoomMeters, radarScanActive]);

  return (
    <div className="flex flex-col items-end gap-1.5 pointer-events-auto">
      <div className="relative w-[124px] h-[124px] sm:w-[176px] sm:h-[176px]">
        <canvas ref={canvasRef} className="w-[124px] h-[124px] sm:w-[176px] sm:h-[176px] block" />
      </div>
      <div className="flex items-center gap-1 bg-[rgba(10,14,14,0.84)] border border-[rgba(154,168,152,0.22)] px-2 py-1 rounded-sm">
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out (-)"
          className="p-0.5 text-[#b7c0b7] hover:text-[#e7ebe6] cursor-pointer"
        >
          <Minus size={12} />
        </button>
        <span className="font-mono-num text-[10px] text-[#9aa39b] w-8 text-center">
          {zoomMeters}m
        </span>
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom In (=)"
          className="p-0.5 text-[#b7c0b7] hover:text-[#e7ebe6] cursor-pointer"
        >
          <Plus size={12} />
        </button>
        <span className="text-[#3f4642] mx-0.5">|</span>
        <button
          type="button"
          onClick={onRadarScan}
          title="Tactical Radar Scan (Q)"
          className={`flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono-num cursor-pointer rounded-sm ${
            radarScanActive
              ? 'text-[#6ee0a0] bg-[rgba(110,224,160,0.12)]'
              : radarScanCooldown > 0
                ? 'text-[#7c857e]'
                : 'text-[#e2a442] hover:bg-[rgba(226,164,66,0.12)]'
          }`}
        >
          <Radio size={11} />
          {radarScanActive ? `${radarScanLeft}s` : radarScanCooldown > 0 ? `${radarScanCooldown}s` : 'Q'}
        </button>
      </div>
    </div>
  );
}
