/*
 * Vogel Lemmings - renderer, input, HUD and main loop (browser only).
 */
(function () {
  'use strict';

  var E = window.VogelEngine;
  var SPR = window.VogelSprites;
  var LEVELS = window.VogelLevels.LEVELS;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  canvas.width = E.VIEW_W;
  canvas.height = E.VIEW_H + E.HUD_H;
  ctx.imageSmoothingEnabled = false;

  var VW = E.VIEW_W, VH = E.VIEW_H, HUD = E.HUD_H;

  var game = null;
  var levelIndex = 0;
  var camX = 0;
  var paused = false;
  var speed = 1;
  var bgImage = null;
  var bgFallback = null;
  var terrainCanvas = null;
  var terrainDirty = true;
  var flash = 0;
  var message = '';
  var messageTick = 0;
  var selectedLemmingId = null;

  // ---------- assets ----------
  function loadBackground(level) {
    bgImage = null;
    bgFallback = null;
    var src = 'assets/levels/' + level.photo.file.replace(/\.jpg$/i, '.jpg');
    var img = new Image();
    img.onload = function () { bgImage = img; };
    img.onerror = function () { bgFallback = makeFallbackBackground(levelIndex); };
    img.src = src;
  }

  // procedural retro background (mountains + sky) used until photos are synced
  function makeFallbackBackground(idx) {
    var c = document.createElement('canvas');
    c.width = 960; c.height = 200;
    var g = c.getContext('2d');
    var hues = ['#1a2a6c', '#274060', '#0f3460', '#533483', '#7b2cbf', '#3c096c', '#5a189a', '#240046'];
    var grad = g.createLinearGradient(0, 0, 0, 200);
    grad.addColorStop(0, hues[idx % hues.length]);
    grad.addColorStop(1, '#000000');
    g.fillStyle = grad;
    g.fillRect(0, 0, 960, 200);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (var i = 0; i < 40; i++) g.fillRect((i * 137 + idx * 53) % 960, (i * 29) % 60, 1, 1);
    g.fillStyle = 'rgba(0,0,0,0.55)';
    for (var m = 0; m < 3; m++) {
      g.beginPath();
      var base = 200 - m * 22;
      g.moveTo(0, 200);
      for (var x = 0; x <= 960; x += 40) g.lineTo(x, base - ((x * 7 + m * 91 + idx * 31) % 60));
      g.lineTo(960, 200);
      g.fill();
    }
    return c;
  }

  // ---------- terrain cache ----------
  function ensureTerrainCanvas() {
    if (!terrainCanvas) {
      terrainCanvas = document.createElement('canvas');
      terrainCanvas.width = game.W;
      terrainCanvas.height = game.H;
    }
    if (terrainCanvas.width !== game.W || terrainCanvas.height !== game.H) {
      terrainCanvas.width = game.W; terrainCanvas.height = game.H;
      terrainDirty = true;
    }
    if (terrainDirty) {
      var g = terrainCanvas.getContext('2d');
      g.clearRect(0, 0, game.W, game.H);
      var img = g.createImageData(game.W, game.H);
      for (var i = 0; i < game.terrain.data.length; i++) {
        if (game.terrain.data[i]) {
          var p = i * 4;
          // golden-brown blocks like the original
          var x = i % game.W, y = (i / game.W) | 0;
          var shade = ((x * 31 + y * 17) % 3) * 12;
          img.data[p] = 150 + shade; img.data[p + 1] = 100 + shade / 2; img.data[p + 2] = 40;
          img.data[p + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      terrainDirty = false;
    }
    return terrainCanvas;
  }

  // ---------- level / game flow ----------
  function startLevel(i) {
    levelIndex = i;
    game = new E.Game(LEVELS[i], { speed: 1 });
    selectedLemmingId = null;
    camX = Math.max(0, Math.min(game.W - VW, game.level.entrance.x - 40));
    paused = false;
    flash = 0;
    message = LEVELS[i].name;
    messageTick = 180;
    loadBackground(LEVELS[i]);
    terrainCanvas = null;
    terrainDirty = true;
  }

  function nextLevel() {
    if (levelIndex + 1 < LEVELS.length) startLevel(levelIndex + 1);
    else { message = 'ALL LEVELS CLEARED!'; messageTick = 600; startLevel(0); }
  }

  // ---------- input ----------
  var SKILL_KEYS = { 1: 'climber', 2: 'floater', 3: 'bomber', 4: 'blocker', 5: 'builder', 6: 'basher', 7: 'miner', 8: 'digger' };

  function canvasPos(ev) {
    var r = canvas.getBoundingClientRect();
    var cx = (ev.touches ? ev.touches[0].clientX : ev.clientX);
    var cy = (ev.touches ? ev.touches[0].clientY : ev.clientY);
    return {
      x: (cx - r.left) / r.width * canvas.width,
      y: (cy - r.top) / r.height * canvas.height
    };
  }

  function skillIconRect(i) {
    return { x: 8 + i * 34, y: VH + 4, w: 30, h: 24 };
  }

  function onTap(ev) {
    ev.preventDefault();
    if (!game) return;
    var p = canvasPos(ev);
    if (p.y >= VH) {
      // HUD: skill icons
      for (var i = 0; i < E.SKILLS.length; i++) {
        var r = skillIconRect(i);
        if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
          if ((game.skillsLeft[E.SKILLS[i]] || 0) > 0) {
            game.selectedSkill = game.selectedSkill === E.SKILLS[i] ? null : E.SKILLS[i];
          }
          return;
        }
      }
      // nuke button (right side)
      if (p.x > VW - 40) { game.nuke = true; return; }
      // pause button
      if (p.x > VW - 70 && p.x <= VW - 44) { paused = !paused; return; }
      return;
    }
    // playfield: select lemming, then assign pending skill
    var wx = p.x + camX, wy = p.y;
    var best = null, bestD = 12 * 12;
    game.lemmings.forEach(function (l) {
      if (l.dead || l.saved) return;
      var dx = l.x - wx, dy = (l.y - 5) - wy;
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = l; }
    });
    if (best && game.selectedSkill) {
      if (game.assignSkill(best.id, game.selectedSkill)) {
        game.selectedSkill = null;
        selectedLemmingId = best.id;
      }
    } else if (best) {
      selectedLemmingId = best.id;
    }
  }

  canvas.addEventListener('mousedown', onTap);
  canvas.addEventListener('touchstart', onTap, { passive: false });

  window.addEventListener('keydown', function (ev) {
    if (!game) return;
    if (SKILL_KEYS[ev.key]) {
      var s = SKILL_KEYS[ev.key];
      if ((game.skillsLeft[s] || 0) > 0) game.selectedSkill = game.selectedSkill === s ? null : s;
    } else if (ev.key === ' ') { paused = !paused; ev.preventDefault(); }
    else if (ev.key === '+' || ev.key === '=') { speed = Math.min(8, speed + 1); }
    else if (ev.key === '-') { speed = Math.max(1, speed - 1); }
    else if (ev.key === 'n' || ev.key === 'N') { game.nuke = true; }
    else if (ev.key === 'ArrowRight') { camX = Math.min(game.W - VW, camX + 16); }
    else if (ev.key === 'ArrowLeft') { camX = Math.max(0, camX - 16); }
  });

  // ---------- HUD ----------
  function drawSkillIcon(g, skill, x, y, w, h, count, selected) {
    g.fillStyle = selected ? '#ffd24a' : '#20242e';
    g.fillRect(x, y, w, h);
    g.strokeStyle = selected ? '#fff' : '#555b6e';
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    g.fillStyle = '#cfe3ff';
    var cx = x + w / 2, cy = y + 9;
    switch (skill) {
      case 'climber': g.fillRect(cx - 1, y + 4, 2, 12); g.fillRect(cx - 4, y + 6, 3, 2); g.fillRect(cx + 2, y + 9, 3, 2); g.fillRect(cx - 4, y + 12, 3, 2); break;
      case 'floater': g.beginPath(); g.arc(cx, cy, 7, Math.PI, 0); g.fill(); g.fillRect(cx - 1, cy, 2, 8); break;
      case 'bomber': g.fillRect(cx - 4, cy - 3, 8, 8); g.fillStyle = '#ff5544'; g.fillRect(cx + 2, cy - 7, 2, 4); g.fillStyle = '#ffd24a'; g.fillRect(cx + 3, cy - 9, 2, 2); break;
      case 'blocker': g.fillRect(cx - 6, cy - 6, 12, 10); g.fillStyle = '#000'; g.fillRect(cx - 4, cy - 4, 3, 3); g.fillRect(cx + 1, cy - 4, 3, 3); break;
      case 'builder': g.fillRect(cx - 6, cy + 4, 5, 3); g.fillRect(cx - 1, cy + 1, 5, 3); g.fillRect(cx + 4, cy - 2, 4, 3); break;
      case 'basher': g.fillRect(cx - 7, cy - 2, 12, 3); g.fillStyle = '#ffd24a'; g.fillRect(cx + 5, cy - 4, 3, 7); break;
      case 'miner': g.fillRect(cx - 6, cy - 1, 10, 2); g.fillStyle = '#ffd24a'; g.fillRect(cx + 2, cy, 3, 7); break;
      case 'digger': g.fillStyle = '#ffd24a'; g.fillRect(cx - 1, cy - 4, 3, 12); g.fillStyle = '#cfe3ff'; g.fillRect(cx - 4, cy + 6, 8, 3); break;
    }
    g.fillStyle = count > 0 ? '#ffffff' : '#666c7e';
    g.font = '8px monospace';
    g.textAlign = 'right';
    g.fillText(String(count), x + w - 2, y + h - 2);
    g.textAlign = 'left';
  }

  function fmtTime(ticks) {
    var s = Math.max(0, Math.ceil(ticks / E.TICK_RATE));
    var m = Math.floor(s / 60), r = s % 60;
    return m + '-' + (r < 10 ? '0' : '') + r;
  }

  function drawHUD(g) {
    g.fillStyle = '#14161d';
    g.fillRect(0, VH, VW, HUD);
    g.fillStyle = '#2a2e3a';
    g.fillRect(0, VH, VW, 2);
    for (var i = 0; i < E.SKILLS.length; i++) {
      var s = E.SKILLS[i];
      drawSkillIcon(g, s, skillIconRect(i).x, skillIconRect(i).y, 30, 24, game.skillsLeft[s] || 0, game.selectedSkill === s);
    }
    g.fillStyle = '#e8ecf4';
    g.font = 'bold 10px monospace';
    var pct = game.percentSaved();
    g.fillText('OUT ' + game.saved, 8, VH - 6 + 0); // will be overwritten below in center
    g.textAlign = 'center';
    g.fillText('OUT ' + game.saved + '   IN ' + pct + '%   TIME ' + fmtTime(game.timeLeft), VW / 2 + 20, VH + 21);
    g.textAlign = 'left';
    // pause + nuke buttons
    g.fillStyle = paused ? '#ffd24a' : '#20242e';
    g.fillRect(VW - 66, VH + 5, 20, 22);
    g.fillStyle = '#e8ecf4';
    g.fillText(paused ? '▶' : 'II', VW - 61, VH + 20);
    g.fillStyle = '#5a1620';
    g.fillRect(VW - 40, VH + 5, 32, 22);
    g.fillStyle = '#ff8080';
    g.fillText('NUKE', VW - 37, VH + 20);
  }

  // ---------- render ----------
  function render() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, VW, VH + HUD);
    if (!game) return;

    // background (photo cover-cropped to camera)
    var bg = bgImage || bgFallback;
    if (bg) {
      var bw = bg.width, bh = bg.height;
      var scale = Math.max(VW / bw, VH / bh);
      var dw = bw * scale, dh = bh * scale;
      ctx.drawImage(bg, camX / game.W * bw * 1, 0, dw, dh, 0, 0, VW, VH);
      // darken slightly so sprites pop like the original dark levels
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(0, 0, VW, VH);
    }

    // terrain
    var tc = ensureTerrainCanvas();
    ctx.drawImage(tc, camX, 0, VW, VH, 0, 0, VW, VH);

    // entrance trapdoor
    var en = game.level.entrance;
    ctx.fillStyle = '#3a3f4d';
    ctx.fillRect(en.x - camX - 8, en.y - 4, 24, 4);
    ctx.fillStyle = '#ffd24a';
    ctx.fillRect(en.x - camX - 8, en.y - 5, 24, 1);

    // exit door
    var ex = game.level.exit;
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(ex.x - camX, ex.y, ex.w, ex.h);
    ctx.fillStyle = '#ffd24a';
    ctx.fillRect(ex.x - camX + 2, ex.y + 2, ex.w - 4, 3);
    ctx.fillStyle = '#000';
    ctx.fillRect(ex.x - camX + ex.w / 2 - 1, ex.y + 8, 3, ex.h - 8);

    // lemmings
    game.lemmings.forEach(function (l) {
      var sx = l.x - camX - 4, sy = l.y - 11;
      if (sx < -10 || sx > VW + 10) return;
      var rows = SPR.frameFor(l, game.tick + l.id);
      if (l.id === selectedLemmingId && !l.dead && !l.saved) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(sx - 1, sy - 1, 10, 13);
      }
      SPR.drawFrame(ctx, rows, Math.round(sx), Math.round(sy), l.dir < 0);
    });

    // explosion flash
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,220,80,' + (flash / 20) + ')';
      ctx.fillRect(0, 0, VW, VH);
      flash--;
    }

    drawHUD(ctx);

    if (messageTick > 0) {
      messageTick--;
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(message, VW / 2 + 1, 31);
      ctx.fillStyle = '#ffd24a';
      ctx.fillText(message, VW / 2, 30);
      ctx.textAlign = 'left';
    }

    if (game.state !== 'playing') {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(0, 0, VW, VH);
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = game.state === 'won' ? '#7ed957' : '#ff5544';
      var txt = game.state === 'won'
        ? 'LEVEL CLEARED! ' + game.percentSaved() + '% SAVED'
        : 'LEVEL FAILED - ' + game.percentSaved() + '% SAVED';
      ctx.fillText(txt, VW / 2, VH / 2 - 8);
      ctx.font = '10px monospace';
      ctx.fillStyle = '#fff';
      ctx.fillText('tap / press any key for next level', VW / 2, VH / 2 + 12);
      ctx.textAlign = 'left';
    }
  }

  // ---------- main loop ----------
  var last = 0, acc = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!game) { render(); return; }
    var dt = Math.min(100, ts - last || 16);
    last = ts;
    if (!paused && game.state === 'playing') {
      acc += dt * speed;
      var stepMs = 1000 / E.TICK_RATE;
      var n = 0;
      while (acc >= stepMs && n < 8) { game.step(); acc -= stepMs; n++; }
      // consume events
      for (var i = 0; i < game.events.length; i++) {
        var e = game.events[i];
        if (e.type === 'explode') { flash = 20; terrainDirty = true; }
        if (e.type === 'die' || e.type === 'save') terrainDirty = terrainDirty || false;
      }
      game.events.length = 0;
      // camera follows selected lemming or average
      if (selectedLemmingId) {
        var l = null;
        game.lemmings.forEach(function (o) { if (o.id === selectedLemmingId) l = o; });
        if (l) camX = Math.max(0, Math.min(game.W - VW, l.x - VW / 2));
      }
    }
    if (game.state !== 'playing' && !loop.done) {
      loop.done = true;
      canvas.addEventListener('mousedown', onceNext);
      canvas.addEventListener('touchstart', onceNext);
      window.addEventListener('keydown', onceNextKey);
    }
    if (game.state === 'playing') loop.done = false;
    render();
  }
  function onceNext(ev) { ev.preventDefault(); loop.done = false; nextLevel(); }
  function onceNextKey() { loop.done = false; nextLevel(); }

  startLevel(0);
  requestAnimationFrame(loop);
})();
