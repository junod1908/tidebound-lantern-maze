// Actors: the crimson keeper and the violet tide sentries, drawn oversized.
// The keeper stands ~82px tall with a white halo ring and squash-and-stretch
// on impacts; sentries span ~88px claw to claw with a pulsing danger ring
// and a red hunt "!" — both read instantly, even in a thumbnail.

import { CELL_PIXELS, COLORS } from './config.js';
import { roundedRect } from './hud.js';

export function drawSentries(ctx, state, timeSeconds) {
  for (const sentry of state.sentries) {
    const cx = sentry.x * CELL_PIXELS;
    const cy = sentry.y * CELL_PIXELS;
    const stunned = sentry.stun > 0;
    const scuttle = stunned ? 0 : Math.sin(sentry.legPhase) * 3;
    const near = sentry.hunting
      || Math.hypot(state.player.x - sentry.x, state.player.y - sentry.y) < 2.8;
    // Danger halo + ring, pulsing faster when the keeper is close.
    const haloR = 52 + Math.sin(timeSeconds * (near ? 9 : 4)) * 6;
    const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, haloR);
    halo.addColorStop(0, near ? 'rgba(255, 70, 90, 0.40)' : 'rgba(168, 85, 247, 0.32)');
    halo.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);
    if (near && !stunned) {
      ctx.strokeStyle = `rgba(220, 38, 38, ${0.55 + Math.sin(timeSeconds * 9) * 0.3})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 14, 44 + Math.sin(timeSeconds * 9) * 4, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sentry.facing * 1.3, 1.3);
    // Shadow.
    ctx.fillStyle = 'rgba(60, 30, 10, 0.30)';
    ctx.beginPath();
    ctx.ellipse(0, 17, 21, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs: three a side, alternating scuttle.
    ctx.strokeStyle = COLORS.sentryDark;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 3; leg += 1) {
        const lift = ((leg % 2 === 0) === (scuttle > 0)) ? 4 : 0;
        ctx.beginPath();
        ctx.moveTo(side * 13, 4 + leg * 5);
        ctx.lineTo(side * 24, 10 + leg * 5 - lift);
        ctx.lineTo(side * 27, 19 - lift);
        ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
    // Shell, violet with a white outline.
    const shell = ctx.createRadialGradient(-5, -9, 3, 0, 0, 26);
    shell.addColorStop(0, '#c084fc');
    shell.addColorStop(0.55, '#9333ea');
    shell.addColorStop(1, COLORS.sentryDark);
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -2, 14, 9.5, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    // Shell spikes.
    ctx.fillStyle = COLORS.sentryDark;
    for (const sx of [-14, -5, 5, 14]) {
      ctx.beginPath();
      ctx.moveTo(sx - 4, -12);
      ctx.lineTo(sx, -21 - Math.abs(sx) * 0.12);
      ctx.lineTo(sx + 4, -12);
      ctx.closePath();
      ctx.fill();
    }
    // Big snapping claws out front.
    const snap = stunned ? 0.25 : 0.45 + Math.abs(Math.sin(timeSeconds * 5.2 + sentry.homeX)) * 0.5;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(21, side * 12);
      ctx.rotate(side * 0.5);
      ctx.fillStyle = COLORS.sentryClaw;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(7, -4.5, 12.5, 6, -snap, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(7, 4.5, 12.5, 6, snap, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.sentry;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Eye stalks — white eyes with dark pupils tracking forward.
    for (const side of [-1, 1]) {
      ctx.strokeStyle = COLORS.sentryDark;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(9, side * 6);
      ctx.lineTo(16, side * 9 - 9);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(17, side * 9 - 11, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2e1065';
      ctx.beginPath();
      ctx.arc(19.4, side * 9 - 11, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (sentry.hunting && !stunned) {
      // Locked on: a big red tell above the shell so the chase is never
      // silent — drawn unscaled so it stays upright whichever way it runs.
      ctx.font = '800 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const bangY = cy - 52 + Math.sin(timeSeconds * 8) * 3;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeText('!', cx, bangY);
      ctx.fillStyle = '#dc2626';
      ctx.fillText('!', cx, bangY);
    }
    if (stunned) {
      ctx.fillStyle = '#b45309';
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('* * *', cx, cy - 44);
    }
  }
}

export function drawPlayer(ctx, state, timeSeconds) {
  const player = state.player;
  const px = player.x * CELL_PIXELS;
  const py = player.y * CELL_PIXELS;
  const bob = player.moving ? Math.abs(Math.sin(player.bobPhase)) * 3.4 : Math.sin(timeSeconds * 2.2) * 1.1;
  // White halo ring under the keeper: the subject reads at any size,
  // no label needed.
  const ring = 27 + Math.sin(timeSeconds * 4.5) * 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(px, py + 25, ring, ring * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, py + 25, ring + 5, (ring + 5) * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(60, 30, 10, 0.28)';
  ctx.beginPath();
  ctx.ellipse(px, py + 26, 19, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Squash-and-stretch anchored at the boots, plus a lean into the run.
  const squash = Math.min(1, state.squash || 0);
  ctx.save();
  ctx.translate(px, py + 24);
  ctx.rotate(Math.max(-0.09, Math.min(0.09, player.vx * 0.016)));
  ctx.scale(1.62 * (1 + squash * 0.22), 1.62 * (1 - squash * 0.30));
  ctx.translate(-px, -(py + 24));

  const topY = py - 20 - bob;
  // Boots scissoring under the cloak hem as the keeper walks.
  const stride = player.moving ? Math.sin(player.bobPhase) * 7 : 0;
  ctx.fillStyle = '#2c1e08';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(px + side * 6 + stride * side, py + 19 - Math.max(0, stride * side) * 0.35,
      5.4, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crimson cloak with a white outline.
  ctx.fillStyle = COLORS.cloak;
  ctx.beginPath();
  ctx.moveTo(px - 13, py + 17 - bob * 0.4);
  ctx.quadraticCurveTo(px - 15, topY + 12, px - 8, topY + 6);
  ctx.lineTo(px + 8, topY + 6);
  ctx.quadraticCurveTo(px + 15, topY + 12, px + 13, py + 17 - bob * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = COLORS.cloakDark;
  ctx.beginPath();
  ctx.moveTo(px - 13, py + 17 - bob * 0.4);
  ctx.lineTo(px + 13, py + 17 - bob * 0.4);
  ctx.lineTo(px + 10, py + 9 - bob * 0.4);
  ctx.lineTo(px - 10, py + 9 - bob * 0.4);
  ctx.closePath();
  ctx.fill();
  // Teal scarf.
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(px - 9, topY + 11, 18, 6);
  // Hood and bright face.
  ctx.fillStyle = COLORS.cloakDark;
  ctx.beginPath();
  ctx.arc(px, topY + 2, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe3c2';
  ctx.beginPath();
  ctx.arc(px, topY + 4, 8.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#26313d';
  const eyeShift = player.facing * 2.2;
  ctx.beginPath();
  ctx.arc(px - 3.4 + eyeShift, topY + 3.4, 1.7, 0, Math.PI * 2);
  ctx.arc(px + 3.4 + eyeShift, topY + 3.4, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#26313d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(px + eyeShift, topY + 6.4, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Lantern held out on the facing side, with its warm halo.
  const lanternX = px + player.facing * 20;
  const lanternSwing = player.moving ? Math.sin(player.bobPhase) * 4.6 : Math.sin(timeSeconds * 2.2) * 1.6;
  const lanternY = py + 2 - bob + lanternSwing;
  const flicker = state.flicker > 0 ? 0.45 + Math.random() * 0.4 : 1;
  const halo = ctx.createRadialGradient(lanternX, lanternY, 2, lanternX, lanternY, 46 * flicker);
  halo.addColorStop(0, 'rgba(255, 214, 110, 0.32)');
  halo.addColorStop(1, 'rgba(255, 214, 110, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lanternX - 48, lanternY - 48, 96, 96);
  ctx.strokeStyle = COLORS.cloakDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(px + player.facing * 8, py - 2 - bob);
  ctx.lineTo(lanternX, lanternY - 8);
  ctx.stroke();
  ctx.fillStyle = '#3a2a12';
  roundedRect(ctx, lanternX - 7, lanternY - 10, 14, 19, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd76e';
  roundedRect(ctx, lanternX - 4.5, lanternY - 6.5, 9, 12, 2);
  ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.ellipse(lanternX, lanternY, 2.6, 4.4 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (state.sentryInvuln > 0) {
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(px, py - 8, 40 + Math.sin(timeSeconds * 10) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}
