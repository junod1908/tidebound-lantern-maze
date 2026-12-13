// Particles: every burst, splash, sparkle, ring and confetti fleck.
// One list, five kinds — dots for pickups, four-point sparks for pearls and
// the exit, drops for water, an expanding ring for big events, and tumbling
// confetti rectangles for reaching a door. Positions are in cell units.

import { CELL_PIXELS } from './config.js';

const CONFETTI_COLORS = ['#ffc21c', '#e11d48', '#25b3a7', '#a855f7', '#38bdf8', '#ffffff'];

export function burstParticles(list, x, y, count, color, speed = 1.6, kind = 'dot') {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    list.push({
      x, y,
      vx: Math.cos(angle) * speed * (0.4 + Math.random() * 0.8),
      vy: Math.sin(angle) * speed * 0.7 - 0.7,
      life: 0.7 + Math.random() * 0.5,
      maxLife: 1.1,
      size: 2.6 + Math.random() * 2.4,
      color, kind,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 9,
      grav: kind === 'spark' ? 0.6 : 2.2,
    });
  }
}

export function splashParticles(list, x, y, count = 10) {
  for (let i = 0; i < count; i += 1) {
    list.push({
      x: x + (Math.random() - 0.5) * 0.5, y,
      vx: (Math.random() - 0.5) * 1.6,
      vy: -(1.2 + Math.random() * 1.8),
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
      size: 2 + Math.random() * 2.2,
      color: '#bfe9ff', kind: 'drop',
      rot: 0, vr: 0, grav: 5.5,
    });
  }
}

export function ringParticle(list, x, y, color) {
  list.push({
    x, y, vx: 0, vy: 0, life: 0.55, maxLife: 0.55,
    size: 6, color, kind: 'ring', rot: 0, vr: 0, grav: 0,
  });
}

export function confettiBurst(list, x, y, count = 46) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const speed = 2.2 + Math.random() * 2.6;
    list.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1 + Math.random() * 0.8,
      maxLife: 1.7,
      size: 3 + Math.random() * 3.4,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      kind: 'confetti',
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 14,
      grav: 3.4,
    });
  }
}

export function updateParticles(list, dt) {
  for (const particle of list) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += particle.grav * dt;
    if (particle.kind === 'confetti') particle.vx *= Math.exp(-1.6 * dt);
    particle.rot += particle.vr * dt;
    particle.life -= dt;
  }
  return list.filter((particle) => particle.life > 0);
}

export function drawParticles(ctx, list) {
  for (const particle of list) {
    const px = particle.x * CELL_PIXELS;
    const py = particle.y * CELL_PIXELS;
    const alpha = Math.max(0, Math.min(1, particle.life / particle.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    if (particle.kind === 'ring') {
      const grown = 1 - particle.life / particle.maxLife;
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 4 * (1 - grown) + 1;
      ctx.beginPath();
      ctx.arc(px, py, 8 + grown * 58, 0, Math.PI * 2);
      ctx.stroke();
    } else if (particle.kind === 'spark') {
      ctx.translate(px, py);
      ctx.rotate(particle.rot);
      const s = particle.size * 1.9;
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.lineTo(s * 0.28, -s * 0.28); ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.28, s * 0.28); ctx.lineTo(0, s); ctx.lineTo(-s * 0.28, s * 0.28);
      ctx.lineTo(-s, 0); ctx.lineTo(-s * 0.28, -s * 0.28);
      ctx.closePath();
      ctx.fill();
    } else if (particle.kind === 'confetti') {
      ctx.translate(px, py);
      ctx.rotate(particle.rot);
      ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
    } else if (particle.kind === 'drop') {
      ctx.beginPath();
      ctx.ellipse(px, py, particle.size * 0.62, particle.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
