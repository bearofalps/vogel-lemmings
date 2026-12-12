/*
 * Procedural sound effects via WebAudio (no audio assets needed).
 */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      var AC = root.AudioContext || root.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (e) { return false; }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted || !ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(master);
    o.start(); o.stop(ctx.currentTime + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (muted || !ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 800;
    var g = ctx.createGain(); g.gain.value = vol || 0.3;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  root.VogelAudio = {
    unlock: function () { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    click: function () { tone(660, 0.06, 'square', 0.08); },
    select: function () { tone(880, 0.08, 'triangle', 0.12); tone(1320, 0.1, 'triangle', 0.08); },
    skill: function () { tone(520, 0.07, 'square', 0.1, 780); },
    spawn: function () { tone(300, 0.09, 'triangle', 0.07, 500); },
    save: function () { tone(784, 0.12, 'sine', 0.16); setTimeout(function () { tone(1046, 0.18, 'sine', 0.16); }, 90); setTimeout(function () { tone(1318, 0.25, 'sine', 0.14); }, 180); },
    die: function () { tone(220, 0.35, 'sawtooth', 0.12, 55); noise(0.25, 0.12, 500); },
    explode: function () { noise(0.7, 0.5, 300); tone(90, 0.6, 'sawtooth', 0.3, 30); },
    dig: function () { noise(0.08, 0.08, 1200); },
    win: function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { setTimeout(function () { tone(f, 0.22, 'triangle', 0.16); }, i * 130); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { setTimeout(function () { tone(f, 0.3, 'sawtooth', 0.12); }, i * 180); }); }
  };
})(typeof self !== 'undefined' ? self : this);
