/*
 * Level definitions. Each level's background photo comes from the user's
 * "VogelWithBearHug" Google Drive folder (see assets/ASSETS.md and
 * tools/fetch_assets.sh). If a photo is missing the renderer falls back
 * to a procedural retro background, so the game is always playable.
 *
 * Coordinate convention: entrance.y and the top of exit platforms are the
 * surface the lemmings stand on; the exit rect starts 10px above it.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VogelLevels = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Chosen from the Drive folder on judgement: downhill runs, bikepark lines,
  // jump sessions and a wide autumn panorama for the menu.
  var PHOTOS = {
    menu:   { file: 'vogel_jesen_2014_20.jpg',        id: '1aPwNxQmcQTxLrFoHhiBsS2S_-V99VI_E' },
    level1: { file: 'downhill_vogel_03.jpg',          id: '1lCYd44YjtfwbqOC4a-LtnbmDtvPh9nYH' },
    level2: { file: 'bpv_avg2014_01.jpg',             id: '1DBJm86YWv1t9fFfzMAcaxnneetS2t-fq' },
    level3: { file: 'vogel_skoki_08.jpg',             id: '1Lw4VOXfUbAGqDkMIXJ9Hx-PiL0Bidf66' },
    level4: { file: 'downhill_vogel_18.jpg',          id: '1msVICxtEQhKUnabEnNT8172-6cZJBuJ1' },
    level5: { file: 'bpv_avg2014_02.jpg',             id: '1tkxGUMCLAEvg6TQ-A6GKxs5XlnrrI2Z' },
    level6: { file: 'bikepark_vogel_avg_2014_38.jpg', id: '1PLlhLnhgnqDFeOrny_sXda9WLyOhYjCe' },
    level7: { file: 'bpv_avg2014_03.jpg',             id: '1uKEJLodYZxXh21i1JJUJJmIXTnp3EfPS' },
    level8: { file: 'Test_vogel_47.jpg',              id: '1Cs2sCPFgTdeP4sSeHBM-DpxJIX7LZ1DJO' }
  };

  function ground(y) { return { x: 0, y: y, w: 960, h: 200 - y }; }

  var LEVELS = [
    {
      name: '1. First Drop',
      photo: PHOTOS.level1,
      width: 960, height: 200,
      entrance: { x: 60, y: 170 },
      exit: { x: 860, y: 140, w: 24, h: 40 },
      lemmings: 10, releaseRate: 50, timeSeconds: 240, requiredPct: 40,
      skills: { climber: 2, floater: 2, bomber: 1, blocker: 2, builder: 3, basher: 0, miner: 0, digger: 1 },
      solid: [
        ground(170),
        { x: 380, y: 120, w: 60, h: 12 },              // middle ledge
        { x: 500, y: 150, w: 60, h: 50 },              // pillar to cross
        { x: 780, y: 120, w: 40, h: 80 },              // wall before exit
        { x: 820, y: 150, w: 140, h: 50 }              // exit platform
      ]
    },
    {
      name: '2. Flow Trail',
      photo: PHOTOS.level2,
      width: 960, height: 200,
      entrance: { x: 40, y: 175 },
      exit: { x: 880, y: 150, w: 24, h: 40 },
      lemmings: 12, releaseRate: 45, timeSeconds: 260, requiredPct: 50,
      skills: { climber: 3, floater: 3, bomber: 1, blocker: 3, builder: 4, basher: 2, miner: 1, digger: 2 },
      solid: [
        ground(175),
        { x: 250, y: 140, w: 80, h: 10 },
        { x: 420, y: 110, w: 70, h: 10 },
        { x: 580, y: 140, w: 60, h: 10 },
        { x: 700, y: 90, w: 16, h: 110 },             // tall wall
        { x: 840, y: 160, w: 120, h: 40 }
      ]
    },
    {
      name: '3. Skoki (Jumps)',
      photo: PHOTOS.level3,
      width: 960, height: 200,
      entrance: { x: 480, y: 180 },
      exit: { x: 60, y: 155, w: 24, h: 40 },
      lemmings: 15, releaseRate: 40, timeSeconds: 280, requiredPct: 50,
      skills: { climber: 2, floater: 4, bomber: 2, blocker: 2, builder: 5, basher: 1, miner: 2, digger: 1 },
      solid: [
        ground(180),
        { x: 200, y: 150, w: 100, h: 10 },
        { x: 380, y: 120, w: 60, h: 10 },
        { x: 0, y: 165, w: 110, h: 35 }                // exit platform on the left
      ]
    },
    {
      name: '4. Steep DH',
      photo: PHOTOS.level4,
      width: 960, height: 200,
      entrance: { x: 30, y: 185 },
      exit: { x: 890, y: 160, w: 24, h: 40 },
      lemmings: 15, releaseRate: 35, timeSeconds: 300, requiredPct: 60,
      skills: { climber: 3, floater: 3, bomber: 2, blocker: 3, builder: 4, basher: 3, miner: 2, digger: 2 },
      solid: [
        ground(185),
        { x: 180, y: 90, w: 14, h: 95 },
        { x: 330, y: 120, w: 14, h: 65 },
        { x: 480, y: 80, w: 14, h: 105 },
        { x: 640, y: 130, w: 14, h: 55 },
        { x: 840, y: 170, w: 120, h: 30 }
      ]
    },
    {
      name: '5. Bikepark Lines',
      photo: PHOTOS.level5,
      width: 960, height: 200,
      entrance: { x: 900, y: 180 },
      exit: { x: 40, y: 150, w: 24, h: 40 },
      lemmings: 18, releaseRate: 35, timeSeconds: 300, requiredPct: 60,
      skills: { climber: 4, floater: 4, bomber: 2, blocker: 4, builder: 6, basher: 3, miner: 3, digger: 2 },
      solid: [
        ground(180),
        { x: 700, y: 100, w: 70, h: 10 },
        { x: 560, y: 140, w: 70, h: 10 },
        { x: 400, y: 100, w: 70, h: 10 },
        { x: 240, y: 140, w: 70, h: 10 },
        { x: 0, y: 160, w: 110, h: 40 }
      ]
    },
    {
      name: '6. Panorama',
      photo: PHOTOS.level6,
      width: 960, height: 200,
      entrance: { x: 60, y: 170 },
      exit: { x: 880, y: 145, w: 24, h: 40 },
      lemmings: 20, releaseRate: 30, timeSeconds: 320, requiredPct: 60,
      skills: { climber: 4, floater: 5, bomber: 3, blocker: 4, builder: 6, basher: 4, miner: 3, digger: 3 },
      solid: [
        ground(170),
        { x: 220, y: 130, w: 90, h: 10 },
        { x: 400, y: 100, w: 90, h: 10 },
        { x: 580, y: 130, w: 90, h: 10 },
        { x: 760, y: 95, w: 16, h: 105 },
        { x: 830, y: 155, w: 130, h: 45 }
      ]
    },
    {
      name: '7. North Face',
      photo: PHOTOS.level7,
      width: 960, height: 200,
      entrance: { x: 470, y: 175 },
      exit: { x: 880, y: 155, w: 24, h: 40 },
      lemmings: 20, releaseRate: 30, timeSeconds: 340, requiredPct: 70,
      skills: { climber: 5, floater: 5, bomber: 3, blocker: 5, builder: 8, basher: 4, miner: 4, digger: 3 },
      solid: [
        ground(175),
        { x: 300, y: 90, w: 60, h: 10 },
        { x: 620, y: 110, w: 60, h: 10 },
        { x: 760, y: 80, w: 14, h: 120 },
        { x: 830, y: 165, w: 130, h: 35 }
      ]
    },
    {
      name: '8. Bear Hug Final',
      photo: PHOTOS.level8,
      width: 960, height: 200,
      entrance: { x: 40, y: 185 },
      exit: { x: 890, y: 160, w: 24, h: 40 },
      lemmings: 25, releaseRate: 25, timeSeconds: 360, requiredPct: 70,
      skills: { climber: 6, floater: 6, bomber: 4, blocker: 6, builder: 10, basher: 5, miner: 5, digger: 4 },
      solid: [
        ground(185),
        { x: 150, y: 100, w: 12, h: 85 },
        { x: 300, y: 70, w: 12, h: 115 },
        { x: 450, y: 110, w: 12, h: 75 },
        { x: 600, y: 75, w: 12, h: 110 },
        { x: 750, y: 120, w: 12, h: 65 },
        { x: 840, y: 170, w: 120, h: 30 }
      ]
    }
  ];

  return { LEVELS: LEVELS, PHOTOS: PHOTOS, MENU_PHOTO: PHOTOS.menu };
});
