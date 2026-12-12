/*
 * Particles, screen shake and flash effects for the modern renderer.
 */
(function (root) {
  'use strict';
  var particles = [];
  var shake = 0;
  var flash = 0;
  var flashColor = '255,255,255';

  function add(p) { particles.push(p); if (particles.length > 600) particles.shift(); }

  function explosion(x, y) {
    shake = Math.min(24, shake + 14);
    flash = 1; flashColor = '255,220,120';
    for (var i = 0; i < 60; i++) {
      var a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 5;
      add({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 40 + Math.random() * 40, max: 80,
        size: 2 + Math.random() * 5, color: Math.random() < 0.5 ? '255,160,60' : (Math.random() < 0.5 ? '255,90,40' : '60,60,70'), grav: 0.08 });
    }
    for (var j = 0; j < 25; j++) {
      var a2 = Math.random() * Math.PI * 2, sp2 = 0.5 + Math.random() * 2;
      add({ x: x, y: y, vx: Math.cos(a2) * sp2, vy: Math.sin(a2) * sp2 - 1, life: 60 + Math.random() * 60, max: 120,
        size: 4 + Math.random() * 8, color: '40,40,48', grav: 0.02, smoke: true });
    }
  }

  function saveFx(x, y) {
    for (var i = 0; i < 18; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, sp = 1 + Math.random() * 2.5;
      add({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 30 + Math.random() * 25, max: 55,
        size: 1.5 + Math.random() * 2.5, color: '140,240,140', grav: 0.05 });
    }
  }

  function poof(x, y, color) {
    for (var i = 0; i < 12; i++) {
      var a = Math.random() * Math.PI * 2, sp = 0.5 + Math.random() * 1.5;
      add({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.5, life: 25 + Math.random() * 20, max: 45,
        size: 2 + Math.random() * 3, color: color || '200,200,210', grav: 0.04 });
    }
  }

  function ambient(x, y, w) {
    if (Math.random() < 0.06) {
      add({ x: x + Math.random() * w, y: 20 + Math.random() * 140, vx: (Math.random() - 0.5) * 0.3, vy: -0.2 - Math.random() * 0.3,
        life: 120 + Math.random() * 120, max: 240, size: 1 + Math.random() * 1.5, color: '255,240,180', grav: 0, firefly: true });
    }
  }

  function update() {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += p.grav || 0; p.life--;
      if (p.life <= 0) particles.splice(i, 1);
    }
    shake = Math.max(0, shake - 0.8);
    flash = Math.max(0, flash - 0.06);
  }

  function draw(ctx) {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = Math.max(0, p.life / p.max);
      ctx.fillStyle = 'rgba(' + p.color + ',' + (p.smoke ? a * 0.35 : a) + ')';
      if (p.firefly) {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
  }

  function drawFlash(ctx, w, h) {
    if (flash > 0) {
      ctx.fillStyle = 'rgba(' + flashColor + ',' + flash * 0.55 + ')';
      ctx.fillRect(0, 0, w, h);
    }
  }

  root.VogelFX = {
    explosion: explosion, save: saveFx, poof: poof, ambient: ambient,
    update: update, draw: draw, drawFlash: drawFlash,
    getShake: function () { return shake; },
    kick: function (v) { shake = Math.min(24, shake + v); }
  };
})(typeof self !== 'undefined' ? self : this);
