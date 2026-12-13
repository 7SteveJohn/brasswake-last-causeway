(function (root) {
  'use strict';

  const L = root.BrassLogic;
  const TAU = Math.PI * 2;
  const C = {
    ink: '#20262a', muted: '#5c6867', brass: '#c99942', brassLight: '#f1d487',
    paper: '#eadbb7', water: '#337b82', cause: '#cdbd91', stone: '#85857d',
    red: '#9d2f38', orange: '#e8863e', blue: '#57a8cf', amber: '#d6a537',
  };

  function roundedRect(ctx, x, y, w, h, radius, fill, stroke, lineWidth = 1) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  function drawText(ctx, value, x, y, size, color = C.ink, weight = '600', align = 'left') {
    ctx.font = `${weight} ${size}px Georgia, serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function tileOrigin(x, y, model) {
    return { x: model.boardX + x * model.tile, y: model.boardY + y * model.tile };
  }

  function unitCenter(x, y, model) {
    const origin = tileOrigin(x, y, model);
    return { x: origin.x + model.tile / 2, y: origin.y + 22 };
  }

  function cellCenter(x, y, model) {
    const origin = tileOrigin(x, y, model);
    return { x: origin.x + model.tile / 2, y: origin.y + model.tile / 2 };
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, dash = []) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 10 * Math.cos(angle - 0.45), y2 - 10 * Math.sin(angle - 0.45));
    ctx.lineTo(x2 - 10 * Math.cos(angle + 0.45), y2 - 10 * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBackground(ctx, width, height) {
    ctx.fillStyle = '#e8d7af';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.globalAlpha = 0.11;
    ctx.strokeStyle = '#725d3d';
    ctx.lineWidth = 1;
    for (let x = -height; x < width; x += 19) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + height, height);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.09;
    for (let i = 0; i < 700; i++) {
      const x = (i * 83) % width;
      const y = (i * 47) % height;
      ctx.fillStyle = i % 2 ? '#65553a' : '#fff4d1';
      ctx.fillRect(x, y, 1 + (i % 3), 1);
    }
    ctx.restore();
  }

  function drawWater(ctx, x, y, size) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 3, y + 3, size - 6, size - 6);
    ctx.clip();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#a8d2c2';
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 3; row++) {
      const waveY = y + 19 + row * 21;
      ctx.beginPath();
      ctx.moveTo(x + 9, waveY);
      ctx.bezierCurveTo(x + 23, waveY - 6, x + 31, waveY + 6, x + 43, waveY);
      ctx.bezierCurveTo(x + 54, waveY - 6, x + 62, waveY + 5, x + 70, waveY);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#123e4a';
    ctx.fillRect(x + 3, y + 50, size - 6, Math.max(0, size - 53));
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#9bd1c2';
    ctx.fillRect(x + 3, y + 4, size - 6, 12);
    ctx.restore();
  }

  function drawCauseway(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = '#a5956f';
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 25);
    ctx.lineTo(x + 68, y + 25);
    ctx.moveTo(x + 22, y + 52);
    ctx.lineTo(x + 57, y + 52);
    ctx.moveTo(x + 31, y + 9);
    ctx.lineTo(x + 28, y + 18);
    ctx.moveTo(x + 61, y + 59);
    ctx.lineTo(x + 65, y + 69);
    ctx.stroke();

    ctx.fillStyle = '#917e59';
    for (const [rx, ry] of [[14, 13], [58, 40], [43, 67]]) {
      ctx.beginPath();
      ctx.arc(x + rx, y + ry, 2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStone(ctx, x, y, size) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 3, y + 3, size - 6, size - 6);
    ctx.clip();
    ctx.strokeStyle = '#676965';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    for (let offset = -70; offset < 120; offset += 13) {
      ctx.beginPath();
      ctx.moveTo(x + offset, y + 74);
      ctx.lineTo(x + offset + 47, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#515653';
    for (const [rx, ry] of [[13, 13], [62, 13], [13, 62], [62, 62]]) {
      ctx.beginPath();
      ctx.arc(x + rx, y + ry, 3, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#b9b39a';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTile(ctx, x, y, type, size) {
    const inset = 3;
    ctx.fillStyle = type === 'water' ? C.water : type === 'stone' ? C.stone : C.cause;
    ctx.fillRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
    if (type === 'water') drawWater(ctx, x, y, size);
    if (type === 'causeway') drawCauseway(ctx, x, y);
    if (type === 'stone') drawStone(ctx, x, y, size);
    ctx.strokeStyle = '#373d3b';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, size, size);
  }

  function drawAlly(ctx, unit, cx, cy) {
    ctx.shadowColor = 'rgba(26, 29, 27, .32)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#b78332';
    ctx.strokeStyle = '#5b4024';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    ctx.fillStyle = '#e6c66b';
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#80582b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#8e672d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy);
    ctx.lineTo(cx + 12, cy);
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx, cy + 12);
    ctx.stroke();
    ctx.fillStyle = '#523a25';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, TAU);
    ctx.fill();

    if (unit.id === 'scout') {
      ctx.fillStyle = '#60777a';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy - 14);
      ctx.lineTo(cx + 13, cy - 22);
      ctx.lineTo(cx + 10, cy - 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#28373a';
      ctx.fillRect(cx - 16, cy - 4, 28, 6);
    }
    if (unit.id === 'gunner') {
      ctx.strokeStyle = '#4b3b2c';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx + 5, cy - 4);
      ctx.lineTo(cx + 31, cy - 18);
      ctx.stroke();
      ctx.strokeStyle = '#d6b15b';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (unit.id === 'ram') {
      ctx.fillStyle = '#6a7270';
      ctx.strokeStyle = '#303e3d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy + 11);
      ctx.lineTo(cx + 18, cy + 11);
      ctx.lineTo(cx + 12, cy + 21);
      ctx.lineTo(cx - 12, cy + 21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawRaider(ctx, cx, cy) {
    ctx.fillStyle = '#762b35';
    ctx.strokeStyle = '#3f2027';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 23, cy + 14);
    ctx.lineTo(cx - 26, cy - 8);
    ctx.lineTo(cx - 12, cy - 23);
    ctx.lineTo(cx, cy - 15);
    ctx.lineTo(cx + 14, cy - 24);
    ctx.lineTo(cx + 25, cy - 4);
    ctx.lineTo(cx + 21, cy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bc4b47';
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 8);
    ctx.lineTo(cx + 2, cy - 17);
    ctx.lineTo(cx + 15, cy - 5);
    ctx.lineTo(cx + 7, cy + 8);
    ctx.lineTo(cx - 10, cy + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f1c36e';
    ctx.beginPath();
    ctx.arc(cx + 5, cy - 3, 3, 0, TAU);
    ctx.fill();
  }

  function drawHealthAndName(ctx, unit, cx, top, size) {
    const label = unit.team === 'ally' ? unit.name.toUpperCase() : 'RAIDER';
    const pipWidth = 9;
    const pipCount = unit.maxHp;
    const barWidth = pipCount * pipWidth + (pipCount - 1);
    const numberWidth = 27;
    const gap = 4;
    const combinedWidth = barWidth + gap + numberWidth;
    const start = cx - combinedWidth / 2;
    ctx.fillStyle = '#362b23';
    ctx.fillRect(start, top + size - 15, barWidth, 6);
    for (let i = 0; i < pipCount; i++) {
      ctx.fillStyle = i < unit.hp
        ? unit.team === 'ally' ? '#edcf70' : '#d25b55'
        : '#6a5a4c';
      ctx.fillRect(start + 1 + i * (pipWidth + 1), top + size - 14, pipWidth - 1, 4);
    }
    drawText(ctx, label, cx, top + size - 27,
      14, unit.team === 'ally' ? '#463521' : '#5c252d', '700', 'center');
    drawText(ctx, `${unit.hp}/${unit.maxHp}`, start + barWidth + gap, top + size - 12,
      14, '#382d26', '700');
  }

  function drawUnit(ctx, unit, model) {
    const p = tileOrigin(unit.x, unit.y, model);
    const { x: cx, y: cy } = unitCenter(unit.x, unit.y, model);
    if (unit.hp <= 0) {
      if (unit.team === 'raider' && model.splash?.id === unit.id) {
        const center = cellCenter(unit.x, unit.y, model);
        ctx.save();
        ctx.beginPath();
        ctx.rect(p.x + 3, p.y + 3, model.tile - 6, model.tile - 6);
        ctx.clip();
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = '#671d2b';
        ctx.strokeStyle = '#351820';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(center.x - 22, center.y + 13);
        ctx.lineTo(center.x - 25, center.y - 7);
        ctx.lineTo(center.x - 12, center.y - 22);
        ctx.lineTo(center.x - 2, center.y - 11);
        ctx.lineTo(center.x + 13, center.y - 24);
        ctx.lineTo(center.x + 24, center.y - 4);
        ctx.lineTo(center.x + 21, center.y + 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.globalAlpha = 0.58;
        ctx.fillStyle = '#337b82';
        ctx.fillRect(p.x + 3, center.y + 1, model.tile - 6, model.tile / 2);
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#9bd1c2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x + 8, center.y + 2);
        ctx.bezierCurveTo(p.x + 23, center.y - 4, p.x + 31, center.y + 7, p.x + 45, center.y + 2);
        ctx.bezierCurveTo(p.x + 54, center.y - 3, p.x + 62, center.y + 6, p.x + model.tile - 6, center.y + 2);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x + 1, p.y + 1, model.tile - 2, model.tile - 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.scale(0.78, 0.78);
    ctx.translate(-cx, -cy);
    if (unit.team === 'ally') drawAlly(ctx, unit, cx, cy);
    else drawRaider(ctx, cx, cy);
    ctx.restore();
    drawHealthAndName(ctx, unit, cx, p.y, model.tile);
  }

  function drawTurnStrip(ctx, state) {
    const x = 744;
    const y = 122;
    const width = 48;
    const height = 44;
    drawText(ctx, 'TURN ORDER', x, y - 23, 15, C.muted, '700');

    L.ORDER.forEach((id, index) => {
      const unit = L.unit(state, id);
      const done = state.done.includes(id);
      const dead = !unit || unit.hp <= 0;
      const current = L.active(state)?.id === id;
      const slotX = x + index * (width + 8);
      const fill = current ? '#d2a64e' : done ? '#b8aa8a' : '#f2e3bd';
      const stroke = current ? '#5a3d24' : '#9a8a68';
      roundedRect(ctx, slotX, y, width, height, 7, fill, stroke, current ? 3 : 1);
      drawText(ctx, `${index + 1}`, slotX + 7, y + 10, 14, current ? '#402a1b' : '#6a5b43', '700');

      const label = dead ? '—' : id.startsWith('r') ? id.toUpperCase() : id.slice(0, 3).toUpperCase();
      drawText(ctx, label, slotX + width / 2, y + 29, 14, dead ? '#776d61' : C.ink, '700', 'center');
      if (done && !dead) {
        ctx.strokeStyle = '#55776f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(slotX + 30, y + 9);
        ctx.lineTo(slotX + 38, y + 17);
        ctx.lineTo(slotX + 30, y + 26);
        ctx.stroke();
      }
    });
  }

  function drawUnitCard(ctx, state, model) {
    const unit = model.inspected || L.active(state);
    const x = 744;
    const y = 214;
    roundedRect(ctx, x, y, 492, 104, 12, 'rgba(247,233,194,.8)', '#8f7c58', 2);
    drawText(ctx, unit ? unit.name.toUpperCase() : '—', x + 18, y + 23, 20,
      unit?.team === 'raider' ? '#812d35' : '#493723', '700');
    if (!unit) return;

    const details = unit.team === 'ally'
      ? `HP ${unit.hp}/4 · Move ${unit.move} · Range ${unit.range}`
      : `HP ${unit.hp}/3`;
    drawText(ctx, details, x + 18, y + 53, 19, C.ink, '600');
    drawText(ctx, unit.team === 'ally' ? 'Clockwork warden' : 'Flood raider', x + 18, y + 82, 14, C.muted, '600');
  }

  function drawButtons(ctx, state) {
    const unit = L.active(state);
    const canAct = unit?.team === 'ally' && unit.hp > 0 && !state.result;
    const attacks = canAct ? L.targets(state, 'attack', unit) : [];
    const shoves = canAct ? L.targets(state, 'shove', unit) : [];
    const buttons = [
      ['1  ATTACK', attacks.length > 0 && !state.acted],
      ['2  SHOVE', shoves.length > 0 && !state.acted],
      ['ENTER  END TURN', canAct],
    ];
    buttons.forEach(([label, enabled], index) => {
      const x = 744 + index * 166;
      roundedRect(ctx, x, 340, 154, 45, 8,
        enabled ? '#c7963e' : '#bdb29a', enabled ? '#60401f' : '#8d806b', 2);
      drawText(ctx, label, x + 77, 363, 15, enabled ? '#2f261d' : '#766d60', '700', 'center');
    });
    drawText(ctx, 'Defeat all 4 raiders', 744, 420, 18, '#453725', '700');
    drawText(ctx, 'Click a blue tile to move · 1 attack · 2 shove · Esc cancel', 744, 451, 14, C.muted, '600');
    drawText(ctx, 'R restarts anytime · hover for field notes', 744, 474, 14, C.muted, '600');
  }

  function drawTargetTiles(ctx, state, model, unit) {
    const mode = model.targetMode;
    if (!mode) return;
    for (const target of L.targets(state, mode, unit)) {
      const p = tileOrigin(target.x, target.y, model);
      const attack = mode === 'attack';
      ctx.save();
      ctx.fillStyle = attack ? 'rgba(202,69,46,.30)' : 'rgba(218,162,44,.36)';
      ctx.strokeStyle = attack ? '#ce5a43' : '#e5b346';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.fillRect(p.x + 6, p.y + 6, model.tile - 12, model.tile - 12);
      ctx.strokeRect(p.x + 9, p.y + 9, model.tile - 16, model.tile - 16);
      ctx.setLineDash([]);
      ctx.beginPath();
      const center = cellCenter(target.x, target.y, model);
      ctx.arc(center.x, center.y, 18, 0, TAU);
      ctx.stroke();
      if (mode === 'shove') {
        drawArrow(ctx, center.x, center.y,
          center.x + (target.x - unit.x) * 27,
          center.y + (target.y - unit.y) * 27, '#f3d16d');
      }
      ctx.restore();
    }
  }

  function drawMoveTiles(ctx, state, model, unit) {
    if (state.moved) return;
    for (const [coordinate, path] of L.paths(state, unit)) {
      if (!path.length) continue;
      const [x, y] = coordinate.split(',').map(Number);
      const p = tileOrigin(x, y, model);
      ctx.save();
      ctx.fillStyle = 'rgba(69,157,207,.34)';
      ctx.strokeStyle = '#69bfe0';
      ctx.lineWidth = 2;
      ctx.fillRect(p.x + 7, p.y + 7, model.tile - 14, model.tile - 14);
      ctx.strokeRect(p.x + 7, p.y + 7, model.tile - 14, model.tile - 14);
      ctx.restore();
    }
  }

  function drawSelectedRing(ctx, unit, model) {
    const p = tileOrigin(unit.x, unit.y, model);
    const center = cellCenter(unit.x, unit.y, model);
    ctx.save();
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(center.x, center.y, 31, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 3;
    const inset = 10;
    ctx.beginPath();
    ctx.moveTo(p.x + inset, p.y + inset + 12);
    ctx.lineTo(p.x + inset, p.y + inset);
    ctx.lineTo(p.x + inset + 12, p.y + inset);
    ctx.moveTo(p.x + model.tile - inset - 12, p.y + inset);
    ctx.lineTo(p.x + model.tile - inset, p.y + inset);
    ctx.lineTo(p.x + model.tile - inset, p.y + inset + 12);
    ctx.moveTo(p.x + inset, p.y + model.tile - inset - 12);
    ctx.lineTo(p.x + inset, p.y + model.tile - inset);
    ctx.lineTo(p.x + inset + 12, p.y + model.tile - inset);
    ctx.stroke();
    ctx.restore();
  }

  function drawOverlays(ctx, state, model) {
    const unit = L.active(state);
    if (!unit || unit.team !== 'ally' || unit.hp <= 0 || state.result) return;
    drawMoveTiles(ctx, state, model, unit);
    drawTargetTiles(ctx, state, model, unit);
    drawSelectedRing(ctx, unit, model);
  }

  function trimmedLine(from, to, sourceRadius, targetRadius) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    return {
      x1: from.x + ux * sourceRadius,
      y1: from.y + uy * sourceRadius,
      x2: to.x - ux * targetRadius,
      y2: to.y - uy * targetRadius,
      angle: Math.atan2(dy, dx),
    };
  }

  function drawArrowHead(ctx, x, y, angle, color, size, outline) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = outline || color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - size * Math.cos(angle - 0.48), y - size * Math.sin(angle - 0.48));
    ctx.lineTo(x - size * Math.cos(angle + 0.48), y - size * Math.sin(angle + 0.48));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawFiringLines(ctx, state, model) {
    const gunner = L.active(state);
    if (!gunner || gunner.id !== 'gunner' || gunner.hp <= 0 || state.acted || state.result) return;
    const from = unitCenter(gunner.x, gunner.y, model);
    for (const target of L.targets(state, 'attack', gunner)) {
      const to = unitCenter(target.x, target.y, model);
      const line = trimmedLine(from, to, 19, 20);
      ctx.save();
      ctx.setLineDash([9, 6]);
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(40,32,21,.95)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(line.x1, line.y1);
      ctx.lineTo(line.x2, line.y2);
      ctx.stroke();
      ctx.strokeStyle = '#f1c45b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(line.x1, line.y1);
      ctx.lineTo(line.x2, line.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(line.x2, line.y2, 7, 0, TAU);
      ctx.strokeStyle = '#ffe391';
      ctx.lineWidth = 3;
      ctx.stroke();
      drawArrowHead(ctx, line.x2, line.y2, line.angle, '#f1c45b', 12, '#493822');
      ctx.restore();
    }
  }

  function drawIntents(ctx, state, model) {
    for (const raider of L.living(state, 'raider')) {
      const target = L.intent(state, raider);
      if (!target) continue;
      const from = unitCenter(raider.x, raider.y, model);
      const to = unitCenter(target.x, target.y, model);
      const line = trimmedLine(from, to, 19, 20);
      ctx.save();
      ctx.setLineDash([7, 4]);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#3a2025';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(line.x1, line.y1);
      ctx.lineTo(line.x2, line.y2);
      ctx.stroke();
      ctx.strokeStyle = '#d43b45';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(line.x1, line.y1);
      ctx.lineTo(line.x2, line.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      drawArrowHead(ctx, line.x2, line.y2, line.angle, '#e14850', 12, '#3a2025');
      ctx.restore();
    }
  }

  function drawResult(ctx, state) {
    if (!state.result) return;
    const x = 770;
    const y = 474;
    const won = state.result === 'win';
    roundedRect(ctx, x, y, 430, 164, 12, won ? '#d7bb6c' : '#a84b48', '#4b3424', 3);
    drawText(ctx, won ? 'CAUSEWAY SECURED' : 'CAUSEWAY LOST', x + 24, y + 38, 27,
      won ? '#302519' : '#fff0d6', '700');
    const survivors = L.counts(state).allies;
    drawText(ctx, won ? `Survivors ${survivors}/3` : `Wardens standing ${survivors}/3`,
      x + 24, y + 83, 20, won ? '#302519' : '#fff0d6', '600');
    roundedRect(ctx, x + 24, y + 105, 140, 40, 7, '#f1dfad', '#674728', 2);
    drawText(ctx, 'Restart  (R)', x + 94, y + 125, 15, '#33271c', '700', 'center');
  }

  function drawFieldNotes(ctx, state) {
    if (state.result) return;
    const x = 744;
    const y = 504;
    roundedRect(ctx, x, y, 492, 194, 10, 'rgba(247,233,194,.68)', '#a18e67', 1.5);
    drawText(ctx, 'FIELD NOTES', x + 14, y + 17, 16, '#493723', '700');

    ctx.fillStyle = 'rgba(69,157,207,.45)';
    ctx.strokeStyle = '#468bb0';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x + 14, y + 31, 17, 15);
    ctx.strokeRect(x + 14, y + 31, 17, 15);
    drawText(ctx, 'Blue = move', x + 42, y + 39, 14, C.ink, '600');

    ctx.fillStyle = 'rgba(202,69,46,.28)';
    ctx.fillRect(x + 14, y + 54, 17, 15);
    ctx.strokeStyle = '#ce5a43';
    ctx.setLineDash([3, 2]);
    ctx.strokeRect(x + 14, y + 54, 17, 15);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 68);
    ctx.lineTo(x + 29, y + 55);
    ctx.stroke();
    ctx.fillStyle = 'rgba(218,162,44,.35)';
    ctx.fillRect(x + 35, y + 54, 17, 15);
    ctx.strokeStyle = '#d6a537';
    ctx.setLineDash([3, 2]);
    ctx.strokeRect(x + 35, y + 54, 17, 15);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x + 35, y + 68);
    ctx.lineTo(x + 50, y + 55);
    ctx.stroke();
    drawText(ctx, 'Stripes = attack / shove target', x + 62, y + 62, 14, C.ink, '600');

    drawArrow(ctx, x + 15, y + 87, x + 39, y + 87, '#d43b45', [4, 3]);
    drawText(ctx, 'Red arrow = raider intent', x + 52, y + 87, 14, C.ink, '600');

    ctx.fillStyle = C.water;
    ctx.fillRect(x + 14, y + 101, 24, 15);
    ctx.strokeStyle = '#9bd1c2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 106);
    ctx.quadraticCurveTo(x + 21, y + 102, x + 26, y + 106);
    ctx.quadraticCurveTo(x + 31, y + 110, x + 36, y + 106);
    ctx.stroke();
    drawText(ctx, 'Water shove = instant kill', x + 48, y + 109, 14, C.ink, '600');

    ctx.fillStyle = C.stone;
    ctx.fillRect(x + 14, y + 123, 24, 15);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 14, y + 123, 24, 15);
    ctx.clip();
    ctx.strokeStyle = '#50534f';
    ctx.lineWidth = 1;
    for (let offset = -10; offset < 30; offset += 6) {
      ctx.beginPath();
      ctx.moveTo(x + 14 + offset, y + 138);
      ctx.lineTo(x + 26 + offset, y + 123);
      ctx.stroke();
    }
    ctx.restore();
    drawText(ctx, 'Stone blocks shots', x + 48, y + 131, 14, C.ink, '600');

    drawText(ctx, 'Turn order: Scout → Gunner → Ram → raiders', x + 14, y + 165, 14, '#51432f', '600');
  }

  function drawEffect(ctx, state, model) {
    const event = model.event;
    if (!event) return;
    const progress = Math.max(0, Math.min(1, model.progress || 0));
    if (event.type === 'move' || event.type === 'push') {
      const unit = L.unit(state, event.id);
      const path = event.path || [{ x: event.x, y: event.y }];
      if (!unit || !path.length) return;
      const scaled = progress * path.length;
      const index = Math.min(path.length - 1, Math.floor(scaled));
      const localProgress = scaled >= path.length ? 1 : scaled - index;
      const from = index === 0 ? event.from : path[index - 1];
      const to = path[index];
      const a = unitCenter(from.x, from.y, model);
      const b = unitCenter(to.x, to.y, model);
      const cx = a.x + (b.x - a.x) * localProgress;
      const cy = a.y + (b.y - a.y) * localProgress;

      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = unit.team === 'ally' ? '#f2d078' : '#a93640';
      ctx.strokeStyle = unit.team === 'ally' ? '#543719' : '#451b23';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (unit.team === 'ally') {
        ctx.arc(cx, cy, 19, 0, TAU);
      } else {
        ctx.moveTo(cx - 16, cy + 12);
        ctx.lineTo(cx - 18, cy - 8);
        ctx.lineTo(cx, cy - 20);
        ctx.lineTo(cx + 18, cy - 7);
        ctx.lineTo(cx + 15, cy + 12);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (event.type === 'shove') {
      const from = cellCenter(event.to.x, event.to.y, model);
      const to = cellCenter(event.push.x, event.push.y, model);
      const x = from.x + (to.x - from.x) * progress;
      const y = from.y + (to.y - from.y) * progress;
      drawArrow(ctx, from.x, from.y, x, y, '#e7b448');
    } else if (event.type === 'attack') {
      const from = unitCenter(event.from.x, event.from.y, model);
      const to = unitCenter(event.to.x, event.to.y, model);
      const x = from.x + (to.x - from.x) * progress;
      const y = from.y + (to.y - from.y) * progress;
      ctx.save();
      ctx.strokeStyle = event.ranged ? '#fff0a0' : '#e48d58';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else if (event.type === 'damage') {
      const center = unitCenter(event.x, event.y, model);
      ctx.save();
      ctx.globalAlpha = 1 - progress * 0.25;
      ctx.strokeStyle = '#fff0c4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(center.x, center.y, 20 + 12 * progress, 0, TAU);
      ctx.stroke();
      drawText(ctx, `−${event.amount}`, center.x, center.y - 20 - 24 * progress,
        20, '#a73737', '700', 'center');
      ctx.restore();
    } else if (event.type === 'blocked') {
      const center = cellCenter(event.x, event.y, model);
      drawText(ctx, 'BLOCKED', center.x, center.y - 15, 14, '#a44630', '700', 'center');
    }
  }

  function drawHover(ctx, state, model) {
    if (!model.hover) return;
    const p = tileOrigin(model.hover.x, model.hover.y, model);
    const unit = L.at(state, model.hover.x, model.hover.y);
    roundedRect(ctx, p.x + 8, p.y - 29, 150, 25, 6, '#2e3534');
    const label = unit
      ? `${unit.name} · HP ${unit.hp}`
      : `${L.terrain(model.hover.x, model.hover.y).toUpperCase()} · ${model.hover.x + 1},${model.hover.y + 1}`;
    drawText(ctx, label, p.x + 16, p.y - 16, 14, '#f5e5bc', '600');
  }

  function render(canvas, state, options = {}) {
    const model = { boardX: 40, boardY: 104, tile: 75, ...options };
    const ctx = canvas.getContext('2d');
    drawBackground(ctx, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(43,40,31,.93)';
    ctx.fillRect(0, 0, canvas.width, 82);
    drawText(ctx, 'BRASSWAKE: THE LAST CAUSEWAY', 36, 29, 27, '#f4d994', '700');
    const totals = L.counts(state);
    drawText(ctx, `Round ${state.round} · Allies ${totals.allies} · Raiders ${totals.raiders} · Defeated ${totals.defeated}/4`,
      36, 62, 20, '#e8d7b5', '600');
    drawText(ctx, 'THE FLOODED CROSSING', 40, 92, 14, '#5b4d39', '700');

    for (let y = 0; y < L.SIZE; y++) {
      for (let x = 0; x < L.SIZE; x++) {
        const p = tileOrigin(x, y, model);
        drawTile(ctx, p.x, p.y, L.terrain(x, y), model.tile);
      }
    }

    drawOverlays(ctx, state, model);
    for (const unit of state.units) {
      const moving = ['move', 'push'].includes(model.event?.type) && model.event.id === unit.id;
      if (moving) continue;
      drawUnit(ctx, unit, model);
    }
    drawEffect(ctx, state, model);
    drawFiringLines(ctx, state, model);
    drawIntents(ctx, state, model);

    if (model.splash) {
      const p = tileOrigin(model.splash.x, model.splash.y, model);
      const center = cellCenter(model.splash.x, model.splash.y, model);
      ctx.save();
      ctx.strokeStyle = '#a7d9cb';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, 18 + i * 8, 8 + i * 5, 0, 0, TAU);
        ctx.stroke();
      }
      const from = cellCenter(model.splash.from.x, model.splash.from.y, model);
      drawArrow(ctx, from.x, from.y, center.x, center.y, '#f3c95d', [4, 4]);
      ctx.restore();
    }

    drawTurnStrip(ctx, state);
    drawUnitCard(ctx, state, model);
    drawButtons(ctx, state);
    drawFieldNotes(ctx, state);
    drawResult(ctx, state);
    drawHover(ctx, state, model);
  }

  root.BrassRender = { render };
})(typeof globalThis !== 'undefined' ? globalThis : this);
