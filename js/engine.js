/*
 * Vogel Lemmings - core game engine (no DOM access, runs in browser and Node).
 * Classic Lemmings mechanics on a destructible pixel terrain.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VogelEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VIEW_W = 320;
  var VIEW_H = 200;
  var HUD_H = 32;

  var WALK_SPEED = 1;
  var GRAVITY = 0.4;
  var MAX_FALL = 4;
  var LETHAL_FALL = 28;
  var TICK_RATE = 60; // logic ticks per second

  var SKILLS = ['climber', 'floater', 'bomber', 'blocker', 'builder', 'basher', 'miner', 'digger'];

  var STATE = {
    WALKER: 'walker', FALLER: 'faller', CLIMBER: 'climber', FLOATER: 'floater',
    BLOCKER: 'blocker', BUILDER: 'builder', BASHER: 'basher', MINER: 'miner',
    DIGGER: 'digger', EXITING: 'exiting', DYING: 'dying', BOMBING: 'bombing'
  };

  function Terrain(w, h) {
    this.w = w; this.h = h;
    this.data = new Uint8Array(w * h);
  }
  Terrain.prototype.solid = function (x, y) {
    x |= 0; y |= 0;
    if (x < 0 || x >= this.w || y < 0) return true; // side walls and ceiling are solid
    if (y >= this.h) return false; // open bottom: lemmings fall out of the world
    return this.data[y * this.w + x] === 1;
  };
  Terrain.prototype.set = function (x, y, v) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = v ? 1 : 0;
  };
  Terrain.prototype.fillRect = function (x, y, w, h, v) {
    for (var j = y; j < y + h; j++) for (var i = x; i < x + w; i++) this.set(i, j, v);
  };
  Terrain.prototype.fillCircle = function (cx, cy, r, v) {
    for (var j = cy - r; j <= cy + r; j++)
      for (var i = cx - r; i <= cx + r; i++)
        if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) this.set(i, j, v);
  };
  Terrain.prototype.explode = function (cx, cy, r) {
    this.fillCircle(cx, cy, r, false);
    // crater: clear a bit above center too so lemmings can be blown out
    this.fillCircle(cx, cy - 2, Math.floor(r * 0.8), false);
  };
  Terrain.prototype.countSolid = function () {
    var n = 0;
    for (var i = 0; i < this.data.length; i++) n += this.data[i];
    return n;
  };

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function Lemming(id, x, y) {
    this.id = id;
    this.x = x; this.y = y; // feet position
    this.dir = 1;
    this.state = STATE.WALKER;
    this.vy = 0;
    this.fallStart = null;
    this.frame = 0;
    this.frameTick = 0;
    this.skill = null;
    this.buildSteps = 0;
    this.bombTimer = null;
    this.digCooldown = 0;
    this.dead = false;
    this.saved = false;
    this.animTick = 0;
  }

  function Game(level, opts) {
    opts = opts || {};
    this.level = level;
    this.W = level.width;
    this.H = level.height;
    this.terrain = new Terrain(this.W, this.H);
    var self = this;
    (level.solid || []).forEach(function (r) {
      if (r.circle) self.terrain.fillCircle(r.x, r.y, r.r, true);
      else self.terrain.fillRect(r.x, r.y, r.w, r.h, true);
    });
    this.lemmings = [];
    this.nextId = 1;
    this.spawned = 0;
    this.spawnTimer = 0;
    this.saved = 0;
    this.dead = 0;
    this.total = level.lemmings;
    this.releaseInterval = Math.max(1, Math.round((level.releaseRate || 60))); // ticks between spawns
    this.timeLeft = (level.timeSeconds || 300) * TICK_RATE;
    this.requiredPct = level.requiredPct || 50;
    this.skillsLeft = {};
    var sk = level.skills || {};
    SKILLS.forEach(function (s) { self.skillsLeft[s] = sk[s] || 0; });
    this.selectedSkill = null;
    this.selectedLemming = null;
    this.tick = 0;
    this.state = 'playing'; // playing | won | lost
    this.speed = opts.speed || 1;
    this.nuke = false;
    this.events = []; // {type, ...} consumed by renderer for sounds/flashes
  }

  Game.prototype.emit = function (type, data) {
    var e = { type: type };
    if (data) for (var k in data) e[k] = data[k];
    this.events.push(e);
  };

  Game.prototype.percentSaved = function () {
    return this.total === 0 ? 0 : Math.floor((this.saved / this.total) * 100);
  };

  Game.prototype.spawn = function () {
    var e = this.level.entrance;
    var l = new Lemming(this.nextId++, e.x, e.y - 1); // feet rest one pixel above the surface line
    this.lemmings.push(l);
    this.spawned++;
    this.emit('spawn', { x: l.x, y: l.y });
    return l;
  };

  Game.prototype.blockers = function () {
    return this.lemmings.filter(function (l) { return !l.dead && !l.saved && l.state === STATE.BLOCKER; });
  };

  Game.prototype.assignSkill = function (id, skill) {
    if (this.state !== 'playing') return false;
    if (SKILLS.indexOf(skill) < 0) return false;
    if ((this.skillsLeft[skill] || 0) <= 0) return false;
    var l = null;
    for (var i = 0; i < this.lemmings.length; i++) if (this.lemmings[i].id === id) l = this.lemmings[i];
    if (!l || l.dead || l.saved) return false;
    var okStates = [STATE.WALKER, STATE.FALLER, STATE.CLIMBER, STATE.FLOATER];
    if (okStates.indexOf(l.state) < 0) return false;
    this.skillsLeft[skill]--;
    l.skill = skill;
    if (skill === 'blocker') { l.state = STATE.BLOCKER; l.vy = 0; l.fallStart = null; }
    else if (skill === 'bomber') { l.state = STATE.BOMBING; l.bombTimer = 5 * TICK_RATE; }
    else if (skill === 'builder') { l.state = STATE.BUILDER; l.buildSteps = 0; }
    else if (skill === 'basher') { l.state = STATE.BASHER; l.digCooldown = 0; }
    else if (skill === 'miner') { l.state = STATE.MINER; l.digCooldown = 0; }
    else if (skill === 'digger') { l.state = STATE.DIGGER; l.digCooldown = 0; }
    else if (skill === 'climber') { l.skill = 'climber'; }
    else if (skill === 'floater') { l.skill = 'floater'; if (l.state === STATE.FALLER) { l.state = STATE.FLOATER; l.vy = 0; l.fallStart = null; } }
    this.emit('skill', { id: id, skill: skill });
    return true;
  };

  Game.prototype.kill = function (l, cause) {
    if (l.dead || l.saved) return;
    l.dead = true;
    l.state = STATE.DYING;
    l.animTick = 0;
    this.dead++;
    this.emit('die', { id: l.id, x: l.x, y: l.y, cause: cause });
  };

  Game.prototype.save = function (l) {
    if (l.dead || l.saved) return;
    l.saved = true;
    l.state = STATE.EXITING;
    l.animTick = 0;
    this.saved++;
    this.emit('save', { id: l.id, x: l.x, y: l.y });
  };

  Game.prototype.isBlockedByBlocker = function (x, y) {
    var bs = this.blockers();
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i];
      if (Math.abs(b.x - x) <= 5 && Math.abs(b.y - y) <= 10) return true;
    }
    return false;
  };

  // move one lemming one tick
  Game.prototype.stepLemming = function (l) {
    var t = this.terrain;
    if (l.dead) { l.animTick++; return; }
    if (l.saved) { l.animTick++; l.x += l.dir; return; }

    switch (l.state) {
      case STATE.BLOCKER:
        l.frameTick++;
        break;

      case STATE.BOMBING: {
        l.bombTimer--;
        l.frameTick++;
        if (l.bombTimer <= 0) {
          t.explode(l.x, l.y - 6, 12);
          this.emit('explode', { x: l.x, y: l.y - 6 });
          // kill lemmings in radius
          var self = this;
          this.lemmings.forEach(function (o) {
            if (o !== l && !o.dead && !o.saved) {
              var dx = o.x - l.x, dy = (o.y - 6) - (l.y - 6);
              if (dx * dx + dy * dy < 14 * 14) self.kill(o, 'bomb');
            }
          });
          this.kill(l, 'bomb');
        }
        break;
      }

      case STATE.BUILDER: {
        l.frameTick++;
        if (l.frameTick % 6 === 0) {
          // build a step up-forward
          var sx = l.x + l.dir * 4, sy = l.y - 8;
          t.fillRect(sx, sy, 6, 3, true);
          l.x += l.dir * 2;
          l.y -= 2;
          if (!t.solid(l.x, l.y + 1)) l.y += 0; // snap handled by gravity below
          l.buildSteps++;
          if (l.buildSteps >= 12) { l.state = STATE.WALKER; l.skill = null; this.emit('skillEnd', { id: l.id }); }
        }
        // gravity for builder
        if (!t.solid(l.x, l.y + 1) && !t.solid(l.x, l.y + 2)) { l.y++; }
        break;
      }

      case STATE.BASHER: {
        l.frameTick++;
        if (l.frameTick % 4 === 0) {
          var bx = l.x + l.dir * 6;
          t.fillRect(bx, l.y - 9, 4, 10, false);
        }
        this.moveWalker(l, true);
        break;
      }

      case STATE.MINER: {
        l.frameTick++;
        if (l.frameTick % 4 === 0) {
          t.fillRect(l.x + l.dir * 4, l.y - 2, 4, 6, false);
        }
        this.moveWalker(l, false);
        break;
      }

      case STATE.DIGGER: {
        l.frameTick++;
        if (l.frameTick % 4 === 0) {
          t.fillRect(l.x - 1, l.y - 2, 4, 6, false);
        }
        var groundNear = false;
        for (var gy = l.y + 1; gy <= l.y + 6; gy++) if (t.solid(l.x, gy)) { groundNear = true; break; }
        if (groundNear) { l.y++; l.frame++; }
        else { l.state = STATE.WALKER; l.skill = null; this.emit('skillEnd', { id: l.id }); }
        break;
      }

      case STATE.FLOATER:
      case STATE.FALLER:
      case STATE.WALKER:
      case STATE.CLIMBER:
      default:
        this.moveWalker(l, true);
        break;
    }

    // exit check
    var ex = this.level.exit;
    if (!l.dead && !l.saved && rectsOverlap(l.x - 3, l.y - 10, 7, 11, ex.x, ex.y, ex.w, ex.h)) {
      this.save(l);
    }
    // fell out of world
    if (!l.dead && !l.saved && l.y > this.H + 20) this.kill(l, 'fall');
  };

  Game.prototype.moveWalker = function (l, allowTurn) {
    var t = this.terrain;
    var isClimber = l.skill === 'climber';
    var isFloater = l.state === STATE.FLOATER || l.skill === 'floater' && l.state === STATE.FALLER;

    // horizontal intent
    var nx = l.x + l.dir * WALK_SPEED;
    var blocked = t.solid(nx, l.y - 4) || t.solid(nx, l.y) || this.isBlockedByBlocker(nx, l.y);

    if (blocked) {
      if (isClimber && !t.solid(l.x, l.y - 11)) {
        // climb up one pixel
        l.y -= 1;
        l.frameTick++;
        if (t.solid(l.x + l.dir, l.y - 4) && !t.solid(l.x, l.y - 12)) l.y -= 1;
        return;
      }
      if (allowTurn) { l.dir *= -1; l.frameTick++; return; }
    } else {
      l.x = nx;
      l.frameTick++;
    }

    // vertical
    var onGround = t.solid(l.x, l.y + 1) || t.solid(l.x + l.dir, l.y + 1);
    if (onGround) {
      // step down if walking off an edge
      if (!t.solid(l.x, l.y + 1) && t.solid(l.x + l.dir, l.y + 1)) { /* keep walking */ }
      l.vy = 0;
      if (l.fallStart !== null) {
        var fall = l.y - l.fallStart;
        l.fallStart = null;
        if (l.state === STATE.FALLER && fall > LETHAL_FALL && l.skill !== 'floater') {
          this.kill(l, 'fall');
          return;
        }
        if (l.state === STATE.FALLER && l.skill === 'floater') { l.state = STATE.WALKER; }
        else if (l.state === STATE.FALLER) l.state = STATE.WALKER;
      }
      if (l.state === STATE.FALLER) l.state = STATE.WALKER;
      if (l.state === STATE.FLOATER) l.state = STATE.WALKER, l.skill = l.skill === 'floater' ? 'floater' : null;
      // walk down slopes
      if (!t.solid(l.x, l.y + 1) && t.solid(l.x, l.y + 2)) l.y += 1;
    } else {
      // falling
      if (l.state !== STATE.FALLER && l.state !== STATE.FLOATER) {
        l.state = STATE.FALLER;
        l.fallStart = l.y;
      }
      if (l.state === STATE.FLOATER || l.skill === 'floater' && l.state === STATE.FALLER) {
        l.state = STATE.FLOATER;
        l.vy = Math.min(l.vy + 0.1, 1);
        l.fallStart = null;
      } else {
        l.vy = Math.min(l.vy + GRAVITY, MAX_FALL);
      }
      l.y += Math.max(1, Math.round(l.vy));
      if (t.solid(l.x, l.y)) { l.y -= 1; }
    }
    l.frame = (l.frame + 1) % 8;
  };

  Game.prototype.step = function () {
    if (this.state !== 'playing') return;
    this.tick++;
    this.timeLeft--;

    // spawning
    if (this.spawned < this.total) {
      this.spawnTimer--;
      if (this.spawnTimer <= 0) {
        this.spawn();
        this.spawnTimer = this.releaseInterval;
      }
    }

    // nuke: everyone bombs
    if (this.nuke) {
      var self = this;
      this.lemmings.forEach(function (l) {
        if (!l.dead && !l.saved && l.state !== STATE.BOMBING && l.state !== STATE.BLOCKER) {
          l.state = STATE.BOMBING; l.bombTimer = 5 * TICK_RATE + (l.id % 10);
        }
      });
      this.nuke = false;
    }

    for (var i = 0; i < this.lemmings.length; i++) this.stepLemming(this.lemmings[i]);

    // cleanup fully-dead after anim
    this.lemmings = this.lemmings.filter(function (l) {
      return !l.dead || l.animTick < 40;
    });

    // win/lose
    var pct = this.percentSaved();
    if (pct >= this.requiredPct) { this.state = 'won'; this.emit('won', { pct: pct }); return; }
    var alive = this.spawned - this.saved - this.dead;
    if (this.timeLeft <= 0) {
      this.state = pct >= this.requiredPct ? 'won' : 'lost';
      this.emit(this.state, { pct: pct });
      return;
    }
    if (this.spawned >= this.total && alive <= 0) {
      this.state = 'lost';
      this.emit('lost', { pct: pct });
    }
  };

  // run n ticks (used by tests and fast-forward)
  Game.prototype.run = function (n) {
    for (var i = 0; i < n && this.state === 'playing'; i++) this.step();
  };

  return {
    Game: Game,
    Terrain: Terrain,
    Lemming: Lemming,
    SKILLS: SKILLS,
    STATE: STATE,
    VIEW_W: VIEW_W,
    VIEW_H: VIEW_H,
    HUD_H: HUD_H,
    TICK_RATE: TICK_RATE,
    LETHAL_FALL: LETHAL_FALL
  };
});
