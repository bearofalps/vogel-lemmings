/*
 * Pixel-art lemming sprites, drawn from string maps (classic look:
 * green hair, blue robe). Palette:
 *   K = black outline, H = green hair, B = blue robe, S = skin, W = white
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VogelSprites = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PALETTE = {
    K: '#000000',
    H: '#2fa832',
    h: '#7ed957',
    B: '#2b5fd9',
    b: '#7fa0ff',
    S: '#f0c8a0',
    W: '#ffffff',
    R: '#e03030'
  };

  // 8 wide x 11 tall body frames. Legs animate in walk frames.
  function frame(rows) { return rows; }

  var WALK = [
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      '.KBBB K.',
      '.KK.KK..',
      '........'
    ]),
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      '.KBBBK..',
      '..KK.KK.',
      '........'
    ]),
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      '.KBBB K.',
      '.KK..KK.',
      '........'
    ]),
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      '..KBBBK.',
      '..KK.KK.',
      '........'
    ])
  ];

  var FALL = frame([
    '..HHHH..',
    '.HHHHHH.',
    '.HSSSSH.',
    '..SSSS..',
    '.BBBBBB.',
    'KBBBBBBK',
    'KBBKBBBK',
    '.KBBBBK.',
    '.KBBBBK.',
    '.KK..KK.',
    'KK....KK'
  ]);

  var FLOAT = [
    frame([
      '.WWWWWW.',
      'WWWWWWWW',
      'WWRRRWW.',
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      '.KBBBBK.',
      '.KK..KK.'
    ]),
    frame([
      '.WWWWWW.',
      'WWWWWWWW',
      'WWRRRWW.',
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      '.KBBBBK.',
      '..KKKK..'
    ])
  ];

  var CLIMB = [
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      'KBBBBBK.',
      'KK...KK.',
      '........'
    ]),
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      '.KBBBBK.',
      '.KK..KK.',
      'KK....K.'
    ])
  ];

  var BLOCK = frame([
    '..HHHH..',
    '.HHHHHH.',
    '.HSSSSH.',
    '..SSSS..',
    '.BBBBBB.',
    'KBKBBK B',
    'KBBBBBBK',
    '.KBBBBK.',
    '.KBBBBK.',
    '.KKKKKK.',
    '........'
  ]);

  var BUILD = frame([
    '..HHHH..',
    '.HHHHHH.',
    '.HSSSSH.',
    '..SSSS..',
    '.BBBBBB.',
    'KBBBBBBK',
    'KBBKBBBK',
    '.KBBBBK.',
    '.KBBBBK.',
    '.KK..KK.',
    '..bbbb..'
  ]);

  var DIG = [
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      '.KBBBBK.',
      '..KBBK..',
      '..K..K..'
    ]),
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      '.KBBBBK.',
      '..KBBK..',
      '...KK...'
    ])
  ];

  var BOMB = [
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      '.KBBBBK.',
      '.KKKKKK.',
      '...R....'
    ]),
    frame([
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      'KBBKBBBK',
      '.KBBBBK.',
      '.KBBBBK.',
      '.KKKKKK.',
      '..RRR...'
    ])
  ];

  var DYING = [
    frame([
      '........',
      '..HHHH..',
      '.HHHHHH.',
      '.HSSSSH.',
      '..SSSS..',
      '.BBBBBB.',
      'KBBBBBBK',
      '........',
      '........',
      '........',
      '........'
    ]),
    frame([
      '........',
      '........',
      '..HHHH..',
      '.HSSSSH.',
      '.BBBBBB.',
      'KBBBBBBK',
      '........',
      '........',
      '........',
      '........',
      '........'
    ]),
    frame([
      '........',
      '........',
      '........',
      '..SSSS..',
      '.BBBBBB.',
      'KBBKBBBK',
      '........',
      '........',
      '........',
      '........',
      '........'
    ]),
    frame([
      '........',
      '........',
      '........',
      '........',
      '.KKKKKK.',
      'KBBBBBBK',
      'KKKKKKKK',
      '........',
      '........',
      '........',
      '........'
    ])
  ];

  var EXIT = WALK;

  function frameFor(l, tick) {
    var f;
    switch (l.state) {
      case 'faller': f = FALL; return f;
      case 'floater': return FLOAT[(tick >> 3) % 2];
      case 'blocker': return BLOCK;
      case 'builder': return BUILD;
      case 'basher':
      case 'miner': return DIG[(tick >> 2) % 2];
      case 'digger': return DIG[(tick >> 2) % 2];
      case 'bombing': return BOMB[(tick >> 2) % 2];
      case 'dying': return DYING[Math.min(3, l.animTick >> 3)];
      case 'exiting': return EXIT[(tick >> 2) % 4];
      default:
        if (l.skill === 'climber') return CLIMB[(tick >> 3) % 2];
        return WALK[(tick >> 2) % 4];
    }
  }

  // draw a frame map onto a 2d context at (x, y) with scale 1 (pixelated canvas)
  function drawFrame(ctx, rows, x, y, flip) {
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row[flip ? row.length - 1 - c : c];
        if (ch === '.' || ch === ' ') continue;
        ctx.fillStyle = PALETTE[ch] || '#ff00ff';
        ctx.fillRect(x + c, y + r, 1, 1);
      }
    }
  }

  return { PALETTE: PALETTE, frameFor: frameFor, drawFrame: drawFrame, WALK: WALK };
});
