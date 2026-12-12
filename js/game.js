/*
 * Vogel Lemmings — modern renderer, menus, input and main loop.
 * Game logic lives in engine.js (unchanged); this file is presentation only.
 * ?retro=1 restores the original fixed 320x232 pixelated look.
 */
(function () {
  'use strict';

  var E = window.VogelEngine;
  var SPR = window.VogelSprites;
  var FX = window.VogelFX;
  var AU = window.VogelAudio;
  var LEVELS = window.VogelLevels.LEVELS;
  var RETRO = /[?&]retro=1/.test(location.search);

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var VW = E.VIEW_W, VH = E.VIEW_H, HUD = E.HUD_H;
  var cssW = 0, cssH = 0, dpr = 1;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cssW = window.innerWidth; cssH = window.innerHeight;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    ctx.imageSmoothingEnabled = !RETRO;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- state ----------
  var state = 'title'; // title | levels | playing | paused | won | lost
  var game = null;
  var levelIndex = 0;
  var camX = 0, camTarget = 0;
  var scale = 1, viewW = VW, viewH = VH + HUD;
  var selectedLemmingId = null;
  var bgImage = null, bgFallbackT = 0;
  var terrainCanvas = null, terrainDirty = true;
  var time = 0;

  function computeView() {
    if (RETRO) {
      scale = Math.min(cssW / VW, (cssH - 40) / (VH + HUD));
      viewW = VW; viewH = VH + HUD;
    } else {
      viewH = 232; // world units visible vertically
      scale = cssH / viewH;
      viewW = cssW / scale;
    }
  }
  computeView();
  window.addEventListener('resize', computeView);

  // ---------- assets ----------
  function loadBackground(level) {
    bgImage = null;
    var img = new Image();
    img.onload = function () { bgImage = img; };
    img.src = 'assets/levels/' + level.photo.file;
  }

  function ensureTerrainCanvas() {
    if (!game) return null;
    if (!terrainCanvas || terrainCanvas.width !== game.W || terrainCanvas.height !== game.H) {
      terrainCanvas = document.createElement('canvas');
      terrainCanvas.width = game.W; terrainCanvas.height = game.H;
      terrainDirty = true;
    }
    if (terrainDirty) {
      var g = terrainCanvas.getContext('2d');
      g.clearRect(0, 0, game.W, game.H);
      var img = g.createImageData(game.W, game.H);
      for (var i = 0; i < game.terrain.data.length; i++) {
        if (game.terrain.data[i]) {
          var p = i * 4, x = i % game.W, y = (i / game.W) | 0;
          var shade = ((x * 31 + y * 17) % 3) * 10;
          img.data[p] = 96 + shade; img.data[p + 1] = 62 + shade; img.data[p + 2] = 34; img.data[p + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      terrainDirty = false;
    }
    return terrainCanvas;
  }

  // ---------- level flow ----------
  function startLevel(i) {
    levelIndex = i;
    game = new E.Game(LEVELS[i]);
    selectedLemmingId = null;
    camX = clampCam(LEVELS[i].entrance.x - viewW / 2);
    camTarget = camX;
    terrainCanvas = null; terrainDirty = true;
    loadBackground(LEVELS[i]);
    state = 'playing';
  }
  function clampCam(x) {
    if (!game) return 0;
    var max = Math.max(0, game.W - viewW);
    return Math.max(0, Math.min(max, x));
  }

  // ---------- input ----------
  var SKILL_KEYS = { 1: 'climber', 2: 'floater', 3: 'bomber', 4: 'blocker', 5: 'builder', 6: 'basher', 7: 'miner', 8: 'digger' };

  function pointer(e) {
    var r = canvas.getBoundingClientRect();
    var cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    var cy = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
    return { x: cx, y: cy };
  }

  function hudRects() {
    // returns screen-space rects for HUD buttons (modern layout)
    var barH = RETRO ? HUD : Math.max(56, cssH * 0.09);
    var y0 = cssH - barH;
    var rects = { barY: y0, barH: barH, skills: [], buttons: {} };
    var n = E.SKILLS.length;
    var bw = RETRO ? 30 : Math.min(52, (cssW * 0.5) / n);
    var gap = RETRO ? 4 : 8;
    var x = RETRO ? 8 : 12;
    for (var i = 0; i < n; i++) {
      rects.skills.push({ x: x, y: y0 + (RETRO ? 4 : 8), w: bw, h: barH - (RETRO ? 8 : 16), skill: E.SKILLS[i] });
      x += bw + gap;
    }
    rects.buttons.pause = { x: cssW - (RETRO ? 66 : 150), y: y0 + (RETRO ? 5 : 8), w: RETRO ? 20 : 40, h: barH - (RETRO ? 10 : 16) };
    rects.buttons.nuke = { x: cssW - (RETRO ? 40 : 104), y: y0 + (RETRO ? 5 : 8), w: RETRO ? 32 : 44, h: barH - (RETRO ? 10 : 16) };
    rects.buttons.mute = { x: cssW - (RETRO ? 40 : 52), y: 10, w: 36, h: 36 };
    return rects;
  }

  function hit(r, p) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

  function overlayButton(cx, cy, w, h, label) {
    return { x: cx - w / 2, y: cy - h / 2, w: w, h: h, label: label };
  }

  function onPress(e) {
    e.preventDefault();
    AU.unlock();
    var p = pointer(e);
    var hr = hudRects();

    if (state === 'title') { AU.click(); state = 'levels'; return; }
    if (state === 'levels') {
      // level cards
      var cols = 4, cw = Math.min(300, cssW / 2 - 40), ch = 110;
      var ox = (cssW - cols * cw - (cols - 1) * 20) / 2, oy = cssH * 0.3;
      for (var i = 0; i < LEVELS.length; i++) {
        var r = { x: ox + (i % cols) * (cw + 20), y: oy + Math.floor(i / cols) * (ch + 20), w: cw, h: ch };
        if (hit(r, p)) { AU.select(); startLevel(i); return; }
      }
      return;
    }
    if (state === 'won' || state === 'lost') {
      var bw = 180, bh = 48;
      var b1 = overlayButton(cssW / 2, cssH / 2 + 60, bw, bh, state === 'won' ? 'NEXT LEVEL' : 'RETRY');
      var b2 = overlayButton(cssW / 2, cssH / 2 + 122, bw, bh, 'LEVEL SELECT');
      if (hit(b1, p)) { AU.click(); if (state === 'won' && levelIndex + 1 < LEVELS.length) startLevel(levelIndex + 1); else startLevel(levelIndex); return; }
      if (hit(b2, p)) { AU.click(); state = 'levels'; return; }
      return;
    }
    if (state === 'paused') {
      var rb = overlayButton(cssW / 2, cssH / 2 + 40, 200, 48, 'RESUME');
      var lb = overlayButton(cssW / 2, cssH / 2 + 104, 200, 48, 'LEVEL SELECT');
      if (hit(rb, p)) { state = 'playing'; return; }
      if (hit(lb, p)) { state = 'levels'; return; }
      return;
    }

    // playing
    if (hit(hr.buttons.mute, p)) { AU.toggleMute(); return; }
    if (hit(hr.buttons.pause, p)) { state = 'paused'; return; }
    if (hit(hr.buttons.nuke, p)) { game.nuke = true; AU.explode(); return; }
    if (p.y >= hr.barY) {
      for (var s = 0; s < hr.skills.length; s++) {
        var sr = hr.skills[s];
        if (hit(sr, p)) {
          if ((game.skillsLeft[sr.skill] || 0) > 0) {
            game.selectedSkill = game.selectedSkill === sr.skill ? null : sr.skill;
            AU.click();
          }
          return;
        }
      }
      return;
    }
    // world tap
    var wx = p.x / scale + camX, wy = p.y / scale;
    var best = null, bestD = 14 * 14;
    game.lemmings.forEach(function (l) {
      if (l.dead || l.saved) return;
      var dx = l.x - wx, dy = (l.y - 5) - wy;
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = l; }
    });
    if (best && game.selectedSkill) {
      if (game.assignSkill(best.id, game.selectedSkill)) {
        AU.skill();
        game.selectedSkill = null;
        selectedLemmingId = best.id;
      }
    } else if (best) {
      selectedLemmingId = best.id;
      AU.select();
    }
  }

  canvas.addEventListener('mousedown', onPress);
  canvas.addEventListener('touchstart', onPress, { passive: false });

  window.addEventListener('keydown', function (ev) {
    AU.unlock();
    if (state === 'title') { state = 'levels'; return; }
    if (state === 'levels') { if (ev.key === 'Escape') state = 'title'; return; }
    if (!game) return;
    if (SKILL_KEYS[ev.key]) {
      var s = SKILL_KEYS[ev.key];
      if ((game.skillsLeft[s] || 0) > 0) game.selectedSkill = game.selectedSkill === s ? null : s;
    } else if (ev.key === ' ') { state = state === 'paused' ? 'playing' : 'paused'; ev.preventDefault(); }
    else if (ev.key === 'm' || ev.key === 'M') { AU.toggleMute(); }
    else if (ev.key === 'n' || ev.key === 'N') { game.nuke = true; }
    else if (ev.key === 'ArrowRight') { camTarget = clampCam(camTarget + 60); }
    else if (ev.key === 'ArrowLeft') { camTarget = clampCam(camTarget - 60); }
  });

  // ---------- drawing helpers ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground() {
    var w = cssW, h = cssH;
    if (RETRO) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, VH); return; }
    if (bgImage) {
      var par = 0.55;
      var bw = bgImage.width, bh = bgImage.height;
      var sc = Math.max((viewW * 1.4) / bw, (viewH * 1.4) / bh) * scale;
      var dw = bw * sc / scale * scale, dh = bh * sc / scale * scale;
      var ox = -camX * par * scale * 0.6, oy = 0;
      ctx.drawImage(bgImage, ox - 40, oy - 40, dw / scale * scale + 80, dh + 80);
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(8,10,24,0.55)');
      g.addColorStop(0.6, 'rgba(8,10,24,0.25)');
      g.addColorStop(1, 'rgba(4,5,12,0.8)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else {
      // animated fallback: night sky, drifting mountains
      var hue = 230 + Math.sin(time * 0.05) * 15;
      var g2 = ctx.createLinearGradient(0, 0, 0, h);
      g2.addColorStop(0, 'hsl(' + hue + ',60%,16%)');
      g2.addColorStop(1, 'hsl(' + (hue + 30) + ',70%,6%)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (var i = 0; i < 50; i++) ctx.fillRect((i * 173 + 31) % w, (i * 97) % (h * 0.4), 1.5, 1.5);
      for (var m = 0; m < 3; m++) {
        ctx.fillStyle = 'hsla(' + (hue + m * 12) + ',40%,' + (10 + m * 5) + '%,0.9)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (var x = 0; x <= w; x += 30) {
          ctx.lineTo(x, h * (0.75 - m * 0.12) - Math.abs(Math.sin(x * 0.008 + time * (0.1 + m * 0.05) + m * 2)) * h * 0.18);
        }
        ctx.lineTo(w, h);
        ctx.fill();
      }
    }
    // vignette
    var v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  }

  function drawTerrain() {
    var tc = ensureTerrainCanvas();
    if (!tc) return;
    var sx = -camX * scale, sy = 0;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(scale, scale);
    if (!RETRO) ctx.imageSmoothingEnabled = true;
    ctx.drawImage(tc, 0, 0);
    if (!RETRO) {
      // sunlit top edge
      ctx.fillStyle = 'rgba(190,255,140,0.7)';
      for (var x = 0; x < game.W; x++) {
        for (var y = 0; y < game.H; y++) {
          if (game.terrain.solid(x, y) && !game.terrain.solid(x, y - 1)) {
            ctx.fillRect(x, y, 1, 2);
            break;
          }
        }
      }
    }
    ctx.restore();
  }

  function drawDoors() {
    var en = game.level.entrance, ex = game.level.exit;
    ctx.save();
    ctx.translate(-camX * scale, 0);
    ctx.scale(scale, scale);
    // entrance
    ctx.fillStyle = '#2a2f3f';
    ctx.fillRect(en.x - 10, en.y - 6, 28, 6);
    ctx.fillStyle = '#ffd24a';
    ctx.fillRect(en.x - 10, en.y - 7, 28, 2);
    // exit
    var pulse = 0.6 + Math.sin(time * 0.1) * 0.4;
    ctx.fillStyle = 'rgba(90,58,26,0.95)';
    ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
    ctx.fillStyle = 'rgba(255,210,74,' + pulse + ')';
    ctx.fillRect(ex.x + 2, ex.y + 2, ex.w - 4, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(ex.x + ex.w / 2 - 1, ex.y + 8, 3, ex.h - 8);
    ctx.restore();
  }

  function drawLemmings() {
    ctx.save();
    ctx.translate(-camX * scale, 0);
    ctx.scale(scale, scale);
    game.lemmings.forEach(function (l) {
      var rows = SPR.frameFor(l, game.tick + l.id);
      var x = Math.round(l.x) - 4, y = Math.round(l.y) - 11;
      if (!RETRO) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(l.x, l.y + 1, 6, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (l.id === selectedLemmingId && !l.dead && !l.saved && !RETRO) {
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1 / scale;
        ctx.beginPath(); ctx.arc(l.x, l.y - 5, 9, 0, Math.PI * 2); ctx.stroke();
      }
      SPR.drawFrame(ctx, rows, x, y, l.dir < 0);
      if (!RETRO) {
        // slight scale-up for readability on hi-dpi
      }
    });
    ctx.restore();
  }

  function fmtTime(ticks) {
    var s = Math.max(0, Math.ceil(ticks / E.TICK_RATE));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  function drawSkillGlyph(skill, cx, cy, s) {
    ctx.strokeStyle = '#dfe8ff';
    ctx.fillStyle = '#dfe8ff';
    ctx.lineWidth = Math.max(1.5, s * 0.09);
    ctx.lineCap = 'round';
    switch (skill) {
      case 'climber':
        ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.4); ctx.lineTo(cx, cy - s * 0.4); ctx.stroke();
        for (var i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx - s * 0.25, cy + i * s * 0.22); ctx.lineTo(cx + s * 0.25, cy + i * s * 0.22); ctx.stroke(); }
        break;
      case 'floater':
        ctx.beginPath(); ctx.arc(cx, cy, s * 0.42, Math.PI, 0); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + s * 0.45); ctx.stroke();
        break;
      case 'bomber':
        ctx.fillRect(cx - s * 0.22, cy - s * 0.12, s * 0.44, s * 0.4);
        ctx.strokeStyle = '#ffd24a';
        ctx.beginPath(); ctx.moveTo(cx + s * 0.1, cy - s * 0.12); ctx.lineTo(cx + s * 0.22, cy - s * 0.3); ctx.stroke();
        ctx.fillStyle = '#ff8040'; ctx.fillRect(cx + s * 0.2, cy - s * 0.38, s * 0.1, s * 0.1);
        break;
      case 'blocker':
        ctx.fillRect(cx - s * 0.35, cy - s * 0.3, s * 0.7, s * 0.55);
        ctx.fillStyle = '#10131c';
        ctx.fillRect(cx - s * 0.22, cy - s * 0.18, s * 0.14, s * 0.14);
        ctx.fillRect(cx + s * 0.08, cy - s * 0.18, s * 0.14, s * 0.14);
        break;
      case 'builder':
        ctx.fillRect(cx - s * 0.4, cy + s * 0.2, s * 0.3, s * 0.18);
        ctx.fillRect(cx - s * 0.05, cy, s * 0.3, s * 0.18);
        ctx.fillRect(cx + s * 0.3, cy - s * 0.2, s * 0.25, s * 0.18);
        break;
      case 'basher':
        ctx.strokeStyle = '#dfe8ff';
        ctx.beginPath(); ctx.moveTo(cx - s * 0.4, cy); ctx.lineTo(cx + s * 0.25, cy); ctx.stroke();
        ctx.strokeStyle = '#ffd24a';
        ctx.beginPath(); ctx.moveTo(cx + s * 0.3, cy - s * 0.25); ctx.lineTo(cx + s * 0.3, cy + s * 0.25); ctx.stroke();
        break;
      case 'miner':
        ctx.strokeStyle = '#dfe8ff';
        ctx.beginPath(); ctx.moveTo(cx - s * 0.35, cy - s * 0.1); ctx.lineTo(cx + s * 0.2, cy + s * 0.15); ctx.stroke();
        ctx.strokeStyle = '#ffd24a';
        ctx.beginPath(); ctx.moveTo(cx + s * 0.25, cy + s * 0.05); ctx.lineTo(cx + s * 0.35, cy + s * 0.4); ctx.stroke();
        break;
      case 'digger':
        ctx.strokeStyle = '#ffd24a';
        ctx.beginPath(); ctx.moveTo(cx, cy - s * 0.4); ctx.lineTo(cx, cy + s * 0.4); ctx.stroke();
        ctx.strokeStyle = '#dfe8ff';
        ctx.beginPath(); ctx.moveTo(cx - s * 0.25, cy + s * 0.3); ctx.lineTo(cx + s * 0.25, cy + s * 0.3); ctx.stroke();
        break;
    }
  }

  function drawHUD() {
    var hr = hudRects();
    var barY = hr.barY, barH = hr.barH;
    if (RETRO) {
      ctx.fillStyle = '#14161d';
      ctx.fillRect(0, barY, cssW, barH);
      ctx.fillStyle = '#2a2e3a';
      ctx.fillRect(0, barY, cssW, 2);
    } else {
      var g = ctx.createLinearGradient(0, barY, 0, cssH);
      g.addColorStop(0, 'rgba(16,20,34,0.88)');
      g.addColorStop(1, 'rgba(8,10,18,0.96)');
      ctx.fillStyle = g;
      ctx.fillRect(0, barY, cssW, barH);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, barY, cssW, 1.5);
    }

    hr.skills.forEach(function (r) {
      var count = game.skillsLeft[r.skill] || 0;
      var selected = game.selectedSkill === r.skill;
      if (RETRO) {
        ctx.fillStyle = selected ? '#ffd24a' : '#20242e';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = selected ? '#fff' : '#555b6e';
        ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      } else {
        ctx.fillStyle = selected ? 'rgba(255,210,74,0.22)' : 'rgba(255,255,255,0.06)';
        rr(r.x, r.y, r.w, r.h, 10); ctx.fill();
        ctx.strokeStyle = selected ? '#ffd24a' : 'rgba(255,255,255,0.18)';
        ctx.lineWidth = selected ? 2 : 1;
        rr(r.x, r.y, r.w, r.h, 10); ctx.stroke();
      }
      var cx = r.x + r.w / 2, cy = r.y + r.h / 2 - (RETRO ? 2 : 2);
      var s = Math.min(r.w, r.h) * (RETRO ? 0.5 : 0.42);
      ctx.save();
      if (count <= 0) ctx.globalAlpha = 0.35;
      if (RETRO) {
        ctx.fillStyle = '#cfe3ff';
        drawSkillGlyph(r.skill, cx, cy, s);
        ctx.fillStyle = count > 0 ? '#fff' : '#666';
        ctx.font = '8px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(String(count), r.x + r.w - 2, r.y + r.h - 2);
      } else {
        drawSkillGlyph(r.skill, cx, cy, s);
        ctx.fillStyle = count > 0 ? '#fff' : 'rgba(255,255,255,0.35)';
        ctx.font = 'bold ' + Math.max(10, r.h * 0.26) + 'px system-ui';
        ctx.textAlign = 'right';
        ctx.fillText(String(count), r.x + r.w - 5, r.y + r.h - 5);
      }
      ctx.restore();
      ctx.textAlign = 'left';
    });

    // center stats
    var pct = game.percentSaved();
    var cxm = cssW / 2 + (RETRO ? 20 : 0);
    ctx.textAlign = 'center';
    if (RETRO) {
      ctx.fillStyle = '#e8ecf4';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('OUT ' + game.saved + '   IN ' + pct + '%   TIME ' + fmtTime(game.timeLeft), cxm, barY + 21);
    } else {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold ' + Math.max(13, barH * 0.3) + 'px system-ui';
      ctx.fillText('OUT ' + game.saved + ' / ' + game.total, cxm, barY + barH * 0.34);
      // progress bar to required %
      var bw2 = Math.min(260, cssW * 0.3), bh2 = 7, bx = cxm - bw2 / 2, by = barY + barH * 0.48;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      rr(bx, by, bw2, bh2, 4); ctx.fill();
      var need = game.requiredPct / 100;
      ctx.fillStyle = pct >= game.requiredPct ? '#7ed957' : '#4aa3ff';
      if (pct > 0) { rr(bx, by, Math.max(6, bw2 * Math.min(1, pct / 100)), bh2, 4); ctx.fill(); }
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx + bw2 * need, by - 3); ctx.lineTo(bx + bw2 * need, by + bh2 + 3); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = Math.max(11, barH * 0.24) + 'px system-ui';
      ctx.fillText(pct + '% saved (need ' + game.requiredPct + '%)   TIME ' + fmtTime(game.timeLeft), cxm, barY + barH * 0.82);
    }
    ctx.textAlign = 'left';

    // pause / nuke / mute buttons
    function btn(r, label, danger) {
      if (RETRO) {
        ctx.fillStyle = danger ? '#5a1620' : '#20242e';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = danger ? '#ff8080' : '#e8ecf4';
        ctx.font = '10px monospace';
        ctx.fillText(label, r.x + 3, r.y + r.h - 7);
      } else {
        ctx.fillStyle = danger ? 'rgba(200,60,70,0.25)' : 'rgba(255,255,255,0.08)';
        rr(r.x, r.y, r.w, r.h, 10); ctx.fill();
        ctx.strokeStyle = danger ? 'rgba(255,110,110,0.7)' : 'rgba(255,255,255,0.2)';
        rr(r.x, r.y, r.w, r.h, 10); ctx.stroke();
        ctx.fillStyle = danger ? '#ff9090' : '#fff';
        ctx.font = 'bold ' + Math.max(10, r.h * 0.3) + 'px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + Math.max(3, r.h * 0.1));
        ctx.textAlign = 'left';
      }
    }
    btn(hr.buttons.pause, state === 'paused' ? '▶' : '❚❚', false);
    btn(hr.buttons.nuke, 'NUKE', true);
    var mb = hr.buttons.mute;
    ctx.font = '18px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(AU.isMuted() ? '🔇' : '🔊', mb.x + mb.w / 2, mb.y + mb.h / 2 + 6);
    ctx.textAlign = 'left';
  }

  function drawTitle() {
    drawBackground();
    ctx.textAlign = 'center';
    var cx = cssW / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(120,220,120,0.8)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#8dff6a';
    ctx.font = '900 ' + Math.min(64, cssW * 0.09) + 'px system-ui';
    ctx.fillText('VOGEL', cx, cssH * 0.32);
    ctx.fillStyle = '#6aa8ff';
    ctx.fillText('LEMMINGS', cx, cssH * 0.32 + Math.min(64, cssW * 0.09));
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = Math.min(16, cssW * 0.025) + 'px system-ui';
    ctx.fillText('a 1991 classic, remastered — on the Vogel bikepark', cx, cssH * 0.32 + Math.min(64, cssW * 0.09) + 34);
    var pulse = 0.6 + Math.sin(time * 0.08) * 0.4;
    ctx.fillStyle = 'rgba(255,210,74,' + pulse + ')';
    ctx.font = 'bold ' + Math.min(22, cssW * 0.035) + 'px system-ui';
    ctx.fillText('TAP TO START', cx, cssH * 0.72);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '12px system-ui';
    ctx.fillText('8 levels · 8 skills · save the required % before time runs out', cx, cssH * 0.72 + 30);
    ctx.textAlign = 'left';
  }

  function drawLevelSelect() {
    drawBackground();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '900 ' + Math.min(34, cssW * 0.05) + 'px system-ui';
    ctx.fillText('SELECT LEVEL', cssW / 2, cssH * 0.16);
    var cols = 4, cw = Math.min(300, cssW / 2 - 40), ch = 110;
    var ox = (cssW - cols * cw - (cols - 1) * 20) / 2, oy = cssH * 0.3;
    for (var i = 0; i < LEVELS.length; i++) {
      var r = { x: ox + (i % cols) * (cw + 20), y: oy + Math.floor(i / cols) * (ch + 20), w: cw, h: ch };
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      rr(r.x, r.y, r.w, r.h, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      rr(r.x, r.y, r.w, r.h, 14); ctx.stroke();
      ctx.fillStyle = '#ffd24a';
      ctx.font = 'bold 20px system-ui';
      ctx.fillText(LEVELS[i].name, r.x + r.w / 2, r.y + 40);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '13px system-ui';
      ctx.fillText(LEVELS[i].lemmings + ' lemmings · save ' + LEVELS[i].requiredPct + '% · ' + fmtTime(LEVELS[i].timeSeconds * E.TICK_RATE), r.x + r.w / 2, r.y + 68);
      ctx.fillStyle = 'rgba(140,240,140,0.9)';
      ctx.font = 'bold 13px system-ui';
      ctx.fillText('▶ PLAY', r.x + r.w / 2, r.y + 92);
    }
    ctx.textAlign = 'left';
  }

  function drawOverlay(title, color, lines, buttons) {
    ctx.fillStyle = 'rgba(4,6,14,0.72)';
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = color; ctx.shadowBlur = 24;
    ctx.fillStyle = color;
    ctx.font = '900 ' + Math.min(40, cssW * 0.07) + 'px system-ui';
    ctx.fillText(title, cssW / 2, cssH / 2 - 20);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = Math.min(16, cssW * 0.026) + 'px system-ui';
    lines.forEach(function (ln, i) { ctx.fillText(ln, cssW / 2, cssH / 2 + 16 + i * 24); });
    buttons.forEach(function (b) {
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      rr(b.x, b.y, b.w, b.h, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      rr(b.x, b.y, b.w, b.h, 12); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px system-ui';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
    });
    ctx.textAlign = 'left';
  }

  // ---------- render ----------
  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (state === 'title') { time++; FX.update(); drawTitle(); return; }
    if (state === 'levels') { time++; FX.update(); drawLevelSelect(); return; }
    if (!game) return;

    var shX = (Math.random() - 0.5) * FX.getShake();
    var shY = (Math.random() - 0.5) * FX.getShake();
    ctx.save();
    ctx.translate(shX, shY);

    drawBackground();
    drawTerrain();
    drawDoors();
    drawLemmings();

    ctx.save();
    ctx.translate(-camX * scale, 0);
    ctx.scale(scale, scale);
    FX.draw(ctx);
    ctx.restore();

    ctx.restore();
    FX.drawFlash(ctx, cssW, cssH);
    drawHUD();

    if (state === 'paused') {
      drawOverlay('PAUSED', '#ffd24a', ['tap RESUME to continue'], [
        overlayButton(cssW / 2, cssH / 2 + 40, 200, 48, 'RESUME'),
        overlayButton(cssW / 2, cssH / 2 + 104, 200, 48, 'LEVEL SELECT')
      ]);
    } else if (state === 'won') {
      drawOverlay('LEVEL CLEARED!', '#7ed957',
        [game.percentSaved() + '% saved (needed ' + game.requiredPct + '%)', LEVELS[levelIndex].name],
        [overlayButton(cssW / 2, cssH / 2 + 60, 180, 48, 'NEXT LEVEL'), overlayButton(cssW / 2, cssH / 2 + 122, 180, 48, 'LEVEL SELECT')]);
    } else if (state === 'lost') {
      drawOverlay('LEVEL FAILED', '#ff5544',
        [game.percentSaved() + '% saved (needed ' + game.requiredPct + '%)', LEVELS[levelIndex].name],
        [overlayButton(cssW / 2, cssH / 2 + 60, 180, 48, 'RETRY'), overlayButton(cssW / 2, cssH / 2 + 122, 180, 48, 'LEVEL SELECT')]);
    }
  }

  // ---------- main loop ----------
  var last = 0, acc = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = Math.min(100, ts - last || 16);
    last = ts;
    time += dt / 16.7;
    if (game && (state === 'playing')) {
      acc += dt;
      var stepMs = 1000 / E.TICK_RATE;
      var n = 0;
      while (acc >= stepMs && n < 8) {
        game.step();
        acc -= stepMs; n++;
        for (var i = 0; i < game.events.length; i++) {
          var e = game.events[i];
          if (e.type === 'explode') { FX.explosion(e.x, e.y); AU.explode(); terrainDirty = true; }
          else if (e.type === 'die') { FX.poof(e.x, e.y - 5, '220,120,120'); AU.die(); }
          else if (e.type === 'save') { FX.save(e.x, e.y - 5); AU.save(); }
          else if (e.type === 'spawn') { FX.poof(e.x, e.y - 4, '255,210,74'); AU.spawn(); }
          else if (e.type === 'won') { AU.win(); state = 'won'; }
          else if (e.type === 'lost') { AU.lose(); state = 'lost'; }
        }
        game.events.length = 0;
      }
      // smooth camera
      if (selectedLemmingId) {
        var l = null;
        game.lemmings.forEach(function (o) { if (o.id === selectedLemmingId && !o.dead) l = o; });
        if (l) camTarget = l.x - viewW / 2;
      }
      camTarget = clampCam(camTarget);
      camX += (camTarget - camX) * 0.12;
      FX.ambient(camX, 0, viewW);
    }
    FX.update();
    render();
  }
  requestAnimationFrame(loop);
})();
