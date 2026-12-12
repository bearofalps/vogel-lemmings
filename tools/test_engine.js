/*
 * Headless tests for the Vogel Lemmings engine. Run: node tools/test_engine.js
 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'js', 'engine.js'));
const LEVELS = require(path.join(__dirname, '..', 'js', 'levels.js')).LEVELS;

let passed = 0, failed = 0;
function ok(cond, name) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.log('  FAIL ' + name); }
}

// floor top at y=180, entrance on the floor
function flatLevel(over) {
  return Object.assign({
    name: 'test', width: 320, height: 200,
    entrance: { x: 20, y: 180 },
    exit: { x: 280, y: 170, w: 24, h: 40 },
    lemmings: 5, releaseRate: 5, timeSeconds: 120, requiredPct: 40,
    skills: { climber: 1, floater: 1, bomber: 1, blocker: 1, builder: 1, basher: 1, miner: 1, digger: 1 },
    solid: [{ x: 0, y: 180, w: 320, h: 20 }]
  }, over || {});
}

console.log('== spawning & walking ==');
{
  const g = new E.Game(flatLevel());
  g.run(10);
  ok(g.spawned === 2, 'two lemmings spawned after 10 ticks (rate 5)');
  const l = g.lemmings[0];
  ok(l.state === 'walker', 'walker state on flat ground (got ' + l.state + ')');
  const x0 = l.x;
  g.run(15);
  ok(g.lemmings[0].x > x0, 'walker moves right (x ' + x0 + ' -> ' + g.lemmings[0].x + ')');
}

console.log('== wall turns lemming around ==');
{
  const g = new E.Game(flatLevel({ solid: [
    { x: 0, y: 180, w: 320, h: 20 }, { x: 60, y: 150, w: 8, h: 30 }
  ] }));
  let everTurned = false, maxX = 0;
  for (let i = 0; i < 250 && g.state === 'playing'; i++) {
    g.step();
    const l = g.lemmings[0];
    if (l) { if (l.dir === -1) everTurned = true; maxX = Math.max(maxX, l.x); }
  }
  ok(maxX <= 59, 'lemming never passed the wall (maxX=' + maxX + ')');
  ok(everTurned, 'lemming turned around at wall');
}

console.log('== fall damage ==');
{
  const g = new E.Game(flatLevel({ solid: [], entrance: { x: 20, y: 100 }, lemmings: 3 }));
  g.run(200);
  ok(g.dead > 0, 'lemmings died from lethal fall / out of world (dead=' + g.dead + ')');
  ok(g.state === 'lost', 'level lost when all die before quota (state=' + g.state + ')');
}

console.log('== floater survives long fall ==');
{
  const g = new E.Game(flatLevel({ solid: [{ x: 0, y: 190, w: 320, h: 10 }], entrance: { x: 20, y: 20 } }));
  g.run(6);
  const l = g.lemmings[0];
  ok(g.assignSkill(l.id, 'floater'), 'floater skill assigned mid-fall');
  g.run(300);
  ok(!l.dead, 'floater survived the fall (y=' + l.y + ')');
}

console.log('== exit saves lemming & wins level ==');
{
  const g = new E.Game(flatLevel({ lemmings: 4, requiredPct: 50, releaseRate: 5 }));
  g.run(60 * 30);
  ok(g.saved >= 2, 'at least 2 saved (saved=' + g.saved + ')');
  ok(g.state === 'won', 'level won at >=50% (state=' + g.state + ', pct=' + g.percentSaved() + ')');
}

console.log('== blocker stops others ==');
{
  const g = new E.Game(flatLevel({ lemmings: 3, releaseRate: 5 }));
  g.run(8);
  const blocker = g.lemmings[0];
  ok(g.assignSkill(blocker.id, 'blocker'), 'blocker assigned');
  const follower = g.lemmings[1];
  g.run(120);
  ok(follower.x < blocker.x + 8 && follower.x > blocker.x - 80,
     'follower blocked near blocker (fx=' + follower.x + ', bx=' + blocker.x + ')');
}

console.log('== digger digs down through terrain ==');
{
  const g = new E.Game(flatLevel({
    lemmings: 1, releaseRate: 1, entrance: { x: 20, y: 100 },
    solid: [{ x: 0, y: 100, w: 320, h: 80 }]
  }));
  g.run(3);
  const l = g.lemmings[0];
  ok(g.assignSkill(l.id, 'digger'), 'digger assigned');
  const y0 = l.y;
  g.run(60);
  ok(l.y > y0 + 10, 'digger sank through terrain (y ' + y0 + ' -> ' + l.y + ')');
}

console.log('== builder climbs a wall ==');
{
  const g = new E.Game(flatLevel({
    lemmings: 1, releaseRate: 1,
    solid: [{ x: 0, y: 180, w: 320, h: 20 }, { x: 80, y: 140, w: 10, h: 40 }]
  }));
  g.run(3);
  const l = g.lemmings[0];
  for (let i = 0; i < 100 && l.x < 72; i++) g.step();
  ok(g.assignSkill(l.id, 'builder'), 'builder assigned at wall (x=' + l.x + ')');
  const y0 = l.y;
  g.run(150);
  ok(l.y < y0 - 8, 'builder gained height (y ' + y0 + ' -> ' + l.y + ')');
}

console.log('== bomber explodes and clears terrain ==');
{
  const g = new E.Game(flatLevel({ lemmings: 1, releaseRate: 1 }));
  g.run(3);
  const l = g.lemmings[0];
  g.run(20);
  const before = g.terrain.countSolid();
  ok(g.assignSkill(l.id, 'bomber'), 'bomber assigned');
  g.run(5 * 60 + 10);
  const after = g.terrain.countSolid();
  ok(after < before, 'terrain removed by explosion (' + before + ' -> ' + after + ')');
  ok(l.dead, 'bomber died in its own blast');
}

console.log('== time limit loses level ==');
{
  const g = new E.Game(flatLevel({ lemmings: 50, timeSeconds: 2, releaseRate: 5, requiredPct: 90 }));
  g.run(60 * 5);
  ok(g.state === 'lost', 'level lost on timeout without quota');
}

console.log('== skill counts are decremented ==');
{
  const g = new E.Game(flatLevel({ lemmings: 3, releaseRate: 5 }));
  g.run(12);
  ok(g.skillsLeft.blocker === 1, 'blocker count starts at 1');
  ok(g.assignSkill(g.lemmings[0].id, 'blocker'), 'first blocker assigned');
  ok(g.skillsLeft.blocker === 0, 'blocker count decremented');
  ok(!g.assignSkill(g.lemmings[1].id, 'blocker'), 'second blocker refused (none left)');
}

console.log('== all 8 shipped levels are well-formed and playable ==');
{
  LEVELS.forEach((lv, i) => {
    const g = new E.Game(lv);
    ok(g.W >= 320 && g.H === 200, 'level ' + (i + 1) + ' dimensions ok');
    ok(lv.entrance && lv.exit && lv.lemmings > 0 && lv.timeSeconds > 0, 'level ' + (i + 1) + ' params ok');
    ok(g.terrain.countSolid() > 0, 'level ' + (i + 1) + ' has terrain');
    ok(g.terrain.solid(lv.entrance.x, lv.entrance.y), 'level ' + (i + 1) + ' entrance stands on surface');
    g.run(120);
    ok(g.spawned > 0, 'level ' + (i + 1) + ' spawns lemmings');
    const l = g.lemmings[0];
    ok(l && Math.abs(l.y - (lv.entrance.y - 1)) <= 2, 'level ' + (i + 1) + ' first lemming on ground (y=' + (l && l.y) + ')');
  });
}

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
