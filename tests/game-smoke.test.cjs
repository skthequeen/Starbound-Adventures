const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function bootGame(initialStorage = {}) {
  const html = fs.readFileSync('www/index.html', 'utf8');
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, 'game script exists');

  const elements = new Map();
  const getElement = id => {
    if (!elements.has(id)) {
      const element={id,hidden:false,textContent:'',onclick:null,disabled:false,className:'',style:{},onpointerdown:null,onpointerup:null,setPointerCapture(){}};
      let markup='';
      Object.defineProperty(element,'innerHTML',{get(){return markup},set(value){markup=String(value);for(const match of markup.matchAll(/<button\\b([^>]*)>([\\s\\S]*?)<\\/button>/g)){const attrs=match[1],buttonId=(attrs.match(/\\bid="([^"]+)"/)||[])[1];if(!buttonId)continue;const child=getElement(buttonId);child.textContent=match[2].replace(/<[^>]*>/g,'').trim();child.disabled=/\\bdisabled(?:\\s|$)/.test(attrs);child.className=(attrs.match(/\\bclass="([^"]*)"/)||[])[1]||'';}}});
      elements.set(id,element);
    }
    return elements.get(id);
  };

  const gradient = { addColorStop() {} };
  const context = new Proxy({}, {
    get(target, key) {
      if (key === 'createLinearGradient') return () => gradient;
      if (!(key in target)) target[key] = () => {};
      return target[key];
    },
    set(target, key, value) { target[key] = value; return true; }
  });
  const canvas = { width: 0, height: 0, style: {}, getContext: () => context };
  const listeners = {};
  let nextFrame = null;
  const local = new Map(Object.entries(initialStorage));

  const sandbox = {
    document: {
      querySelector: selector => selector === '#game' ? canvas : null,
      getElementById: getElement,
      addEventListener: (name, fn) => { listeners['document:'+name] = fn; },
      hidden: false
    },
    addEventListener: (name, fn) => { listeners[name] = fn; },
    requestAnimationFrame: fn => { nextFrame = fn; return 1; },
    devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, window: { visualViewport: null },
    localStorage: {
      getItem: key => local.has(key) ? local.get(key) : null,
      setItem: (key, value) => local.set(key, String(value))
    },
    location: { reload() {} },
    console, Math, JSON, Number, Array, Object, String, Date
  };

  const closureEnd = match[1].lastIndexOf('})();');
  assert.notEqual(closureEnd, -1, 'game closure exists for test instrumentation');
  const instrumented = match[1].slice(0, closureEnd) +
    'globalThis.__gameTest = { get platforms(){return platforms}, get player(){return player}, get level(){return level}, set level(v){level=v}, get frameNumber(){return frame}, set frameNumber(v){frame=v}, get keys(){return keys}, get saved(){return saved}, get portal(){return portal}, get hazards(){return hazards}, get pickups(){return pickups}, get enemies(){return enemies}, get checkpoint(){return checkpoint}, get worldWidth(){return worldWidth}, get viewWidth(){return W}, get viewHeight(){return H}, get viewScale(){return viewScale}, get stageOffsetX(){return stageOffsetX}, get stageOffsetY(){return stageOffsetY}, get lives(){return lives}, get score(){return score}, get coins(){return coins}, get speedTimer(){return speedTimer}, set speedTimer(v){speedTimer=v}, get shieldTimer(){return shieldTimer}, set shieldTimer(v){shieldTimer=v}, get worldToast(){return worldToast}, update, makeLevel, save, resumeSaved };' +
    match[1].slice(closureEnd);
  vm.runInNewContext(instrumented, sandbox, { timeout: 1000 });
  return {
    debug: sandbox.__gameTest,
    document: sandbox.document,
    elements, listeners, local,
    frame() { assert.equal(typeof nextFrame, 'function'); const fn = nextFrame; nextFrame = null; fn(); },
    canvas,
    set sandboxWidth(value) { sandbox.innerWidth=value; },
    set sandboxHeight(value) { sandbox.innerHeight=value; }
  };
}


test('wide phone viewports use a centred 1.9:1 gameplay stage instead of exposing an excessively wide world', () => {
  const game = bootGame();
  assert.equal(game.debug.viewHeight, 720);
  assert.equal(game.debug.viewWidth, 1280);
  game.sandboxWidth = 2400;
  game.sandboxHeight = 1080;
  game.listeners.resize();
  assert.equal(game.debug.viewHeight, 720);
  assert.equal(game.debug.viewWidth, 1368);
  assert.equal(game.debug.viewScale, 1.5);
  assert.equal(game.debug.stageOffsetX, 174);
  assert.equal(game.debug.stageOffsetY, 0);
  assert.equal(game.canvas.width, 2400);
  assert.equal(game.canvas.height, 1080);
});

test('standard 16:9 screens retain the original full-frame composition', () => {
  const game = bootGame();
  game.sandboxWidth = 1280;
  game.sandboxHeight = 720;
  game.listeners.resize();
  assert.equal(game.debug.viewWidth, 1280);
  assert.equal(game.debug.viewHeight, 720);
  assert.equal(game.debug.stageOffsetX, 0);
  assert.equal(game.debug.stageOffsetY, 0);
});

test('narrower landscape screens centre the game without cropping its vertical playfield', () => {
  const game = bootGame();
  game.sandboxWidth = 1280;
  game.sandboxHeight = 800;
  game.listeners.resize();
  assert.equal(game.debug.viewWidth, 1280);
  assert.equal(game.debug.viewHeight, 720);
  assert.equal(game.debug.stageOffsetY, 40);
});

test('game boots and draws its opening screen without a missing-player crash', () => {
  const game = bootGame();
  assert.ok(game.elements.get('start'));
  assert.equal(game.elements.get('hud').hidden, true);
});

test('new adventure starts and the animation loop advances', () => {
  const game = bootGame();
  const start = game.elements.get('start');
  assert.equal(typeof start.onclick, 'function');
  start.onclick();
  assert.equal(game.elements.get('menu').hidden, true);
  assert.equal(game.elements.get('hud').hidden, false);
  assert.doesNotThrow(() => game.frame());
});

test('keyboard input is registered and the sound control is interactive', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  assert.equal(typeof game.listeners.keydown, 'function');
  assert.equal(typeof game.listeners.keyup, 'function');
  assert.equal(typeof game.elements.get('soundBtn').onclick, 'function');
  assert.doesNotThrow(() => {
    game.listeners.keydown({ key: ' ', preventDefault() {} });
    game.frame();
    game.listeners.keyup({ key: ' ' });
    game.frame();
  });
});

test('sound preference is persisted when toggled', () => {
  const game = bootGame();
  const sound = game.elements.get('soundBtn');
  assert.equal(sound.textContent, '♪ SOUND: ON');
  sound.onclick();
  assert.equal(sound.textContent, '♪ SOUND: OFF');
  assert.equal(game.local.get('starbound-sound'), 'off');
});

test('shield power-up protects against both hazards and enemies', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  assert.ok(script.includes('shieldTimer=480'));
  assert.ok(script.includes('player.inv<=0&&shieldTimer<=0'));
  assert.ok(script.includes('if(shieldTimer>0)shieldTimer--'));
  assert.ok(script.includes("p.type==='shield'"));
});

test('save records are versioned and restored statistics are bounded', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  assert.ok(script.includes('saveVersion:3'));
  assert.ok(script.includes('Math.min(5,saved.lives)'));
  assert.ok(script.includes('Number.isFinite(saved.score)'));
});

test('all ten realms have dedicated layout and platform palettes', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  assert.ok(script.includes('const patterns=[[0,1,0,2,0,1]'));
  assert.ok(script.includes('const platformPalettes=['));
  assert.ok(script.includes('worlds[level]'));
});

test('realm arrival banner and checkpoint marker are present', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  assert.ok(script.includes('worldToast=150'));
  assert.ok(script.includes('fillText(worlds[level][0]'));
  assert.ok(script.includes('checkpoint.x>80'));
});

test('active power-ups expose readable countdowns in the HUD', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  assert.ok(html.includes('id="abilities"'));
  assert.ok(html.includes('id="shieldStatus"'));
  assert.ok(html.includes('id="speedStatus"'));
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  assert.ok(script.includes("Math.ceil(shieldTimer/60)+'s'"));
  assert.ok(script.includes("Math.ceil(speedTimer/60)+'s'"));
});

test('saved adventures can be continued with restored progress and bounded values', () => {
  const record = {
    saveVersion: 2, hasSave: true, currentWorld: 4, score: 1250,
    coins: 17, totalCoins: 42, lives: 99, playerX: 900,
    playerY: 9999, checkpointX: 850, checkpointY: 500,
    pickups: [], enemies: []
  };
  const game = bootGame({ 'starbound-adventure-save': JSON.stringify(record) });
  assert.equal(game.elements.get('continue').hidden, false);
  game.elements.get('continue').onclick();
  assert.equal(game.elements.get('hud').hidden, false);
  assert.match(game.elements.get('world').textContent, /OCEAN DREAMS/);
  assert.equal(game.elements.get('score').textContent, '1,250');
  assert.equal(String(game.elements.get('coins').textContent), '17');
  assert.equal(String(game.elements.get('lives').textContent), '5');
  assert.doesNotThrow(() => game.frame());
});

test('corrupt local save data falls back to a fresh opening screen', () => {
  const game = bootGame({ 'starbound-adventure-save': '{not valid json' });
  assert.equal(game.elements.get('continue').hidden, true);
  assert.equal(game.elements.get('hud').hidden, true);
  assert.doesNotThrow(() => game.frame());
});

test('pause and resume preserve the active game state', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.elements.get('pauseBtn').onclick();
  assert.equal(game.elements.get('menu').hidden, false);
  assert.equal(typeof game.elements.get('resume').onclick, 'function');
  game.elements.get('resume').onclick();
  assert.equal(game.elements.get('menu').hidden, true);
  assert.equal(game.elements.get('hud').hidden, false);
  assert.doesNotThrow(() => game.frame());
});

test('moving platforms are generated, animated and carry a grounded player', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  assert.ok(script.includes('amplitude:moving?24:0'));
  assert.ok(script.includes('platform.y=platform.baseY+Math.sin'));
  assert.ok(script.includes('player.y+=carriedPlatform.y-carriedPlatform.previousY'));
  assert.ok(script.includes("p.moving?'#263b68'"));
  const game = bootGame();
  game.elements.get('start').onclick();
  assert.doesNotThrow(() => { for (let i = 0; i < 5; i++) game.frame(); });
});

test('moving platform physics keeps a grounded player aligned with the platform', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.debug.level = 1;
  game.debug.makeLevel();
  const platform = game.debug.platforms.find(p => p.moving);
  assert.ok(platform, 'a moving platform exists in a realm that supports them');
  const player = game.debug.player;
  player.x = platform.x + 20;
  player.y = platform.y - player.h;
  player.vy = 0;
  player.ground = true;
  player.platformRef = platform;
  game.debug.frameNumber = 20;
  game.debug.update();
  assert.notEqual(platform.y, platform.baseY, 'platform position changes over time');
  assert.ok(Math.abs((player.y + player.h) - platform.y) < 0.001,
    'player remains standing on the moving platform after its movement');
  assert.equal(player.ground, true);
});

test('jumping from a moving platform releases the platform carry state', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.debug.level = 1;
  game.debug.makeLevel();
  const platform = game.debug.platforms.find(p => p.moving);
  const player = game.debug.player;
  player.x = platform.x + 20;
  player.y = platform.y - player.h;
  player.vy = 0;
  player.ground = true;
  player.platformRef = platform;
  game.debug.keys[' '] = true;
  game.debug.update();
  assert.equal(player.ground, false);
  assert.equal(player.platformRef, null);
  assert.ok(player.vy < 0, 'jump impulse is applied');
});

test('variable jump height cuts upward momentum when jump is released', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const player = game.debug.player;
  player.ground = true;
  player.platformRef = null;
  player.jumps = 0;
  player.vy = -12;
  game.debug.update();
  assert.ok(player.vy > -12, 'released jump reduces upward velocity');
});

test('gamepad input is supported without requiring a connected controller', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  assert.doesNotThrow(() => game.debug.update());
  const html = fs.readFileSync('www/index.html', 'utf8');
  assert.ok(html.includes('navigator.getGamepads'));
  assert.ok(html.includes('axis<-.35'));
  assert.ok(html.includes('pad.buttons[0]'));
});

test('the game pauses and clears held controls when the app is backgrounded', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.document.hidden = true;
  game.listeners['document:visibilitychange']();
  assert.equal(game.elements.get('menu').hidden, false);
  assert.equal(typeof game.elements.get('resume').onclick, 'function');
});

test('save recovery loads the backup when the primary save is corrupt', () => {
  const backup = {
    saveVersion: 3, hasSave: true, currentWorld: 2, score: 730,
    coins: 9, totalCoins: 20, lives: 4, playerX: 400, playerY: 300,
    checkpointX: 350, checkpointY: 450, pickups: [], enemies: []
  };
  const game = bootGame({
    'starbound-adventure-save': '{broken',
    'starbound-adventure-save-backup': JSON.stringify(backup)
  });
  assert.equal(game.elements.get('continue').hidden, false);
  game.debug.resumeSaved();
  assert.match(game.elements.get('world').textContent, /FROSTBITE PEAKS/);
  assert.equal(game.elements.get('score').textContent, '730');
});

test('new saves use schema version three and retain a previous valid backup', () => {
  const previous = JSON.stringify({saveVersion:2,hasSave:true,currentWorld:0,score:10,coins:1,lives:3});
  const game = bootGame({'starbound-adventure-save':previous});
  game.elements.get('start').onclick();
  assert.equal(game.debug.saved.saveVersion, 3);
  assert.equal(game.local.get('starbound-adventure-save-backup'), previous);
  assert.ok(JSON.parse(game.local.get('starbound-adventure-save')).hasSave);
});

test('all ten worlds retain unique names, palette and themed icon entries', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  assert.ok(script.includes("['MOONLIGHT FOREST'"));
  assert.ok(script.includes("['CELESTIAL KINGDOM'"));
  assert.equal((script.match(/\['[A-Z ]+','#/g) || []).length >= 10, true);
});

test('platform and hazard collections are reset cleanly between worlds', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.debug.level = 4;
  game.debug.makeLevel();
  const firstCount = game.debug.platforms.length;
  game.debug.level = 5;
  game.debug.makeLevel();
  assert.equal(game.debug.platforms.length, firstCount);
  assert.ok(game.debug.platforms.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
});

test('all moving platforms have bounded vertical travel and stable base positions', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  for (let world = 1; world < 9; world++) {
    game.debug.level = world;
    game.debug.makeLevel();
    for (const p of game.debug.platforms.filter(item => item.moving)) {
      assert.ok(p.amplitude > 0 && p.amplitude <= 24);
      assert.equal(p.baseY, p.y);
      assert.ok(p.phase >= 0);
    }
  }
});

test('touch control pointer handlers are wired for all three buttons', () => {
  const game = bootGame();
  for (const id of ['left','right','jump']) {
    const button = game.elements.get(id);
    assert.equal(typeof button.onpointerdown, 'function');
    assert.equal(typeof button.onpointerup, 'function');
  }
});

test('keyboard blur clears movement state and safely pauses play', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.listeners.blur();
  assert.equal(game.elements.get('menu').hidden, false);
  assert.equal(typeof game.elements.get('resume').onclick, 'function');
});

test('each realm generates a reachable portal inside its world bounds', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  for (let world = 0; world < 10; world++) {
    game.debug.level = world;
    game.debug.makeLevel();
    assert.ok(game.debug.portal.x > 0);
    assert.ok(game.debug.portal.x + game.debug.portal.w <= game.debug.worldWidth);
    assert.ok(game.debug.portal.y >= 0 && game.debug.portal.y < 590);
  }
});

test('each realm generates valid platforms with positive dimensions', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  for (let world = 0; world < 10; world++) {
    game.debug.level = world;
    game.debug.makeLevel();
    assert.ok(game.debug.platforms.length >= 30);
    for (const p of game.debug.platforms) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
      assert.ok(p.w > 0 && p.h > 0);
      assert.ok(p.x >= 0 && p.x + p.w <= game.debug.worldWidth + 1);
    }
  }
});

test('each realm creates only recognised collectible types', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const valid = new Set(['coin','heart','shield','bolt','chest','star']);
  for (let world = 0; world < 10; world++) {
    game.debug.level = world;
    game.debug.makeLevel();
    assert.equal(game.debug.pickups.length, 27);
    for (const pickup of game.debug.pickups) {
      assert.ok(valid.has(pickup.type));
      assert.equal(pickup.got, false);
    }
  }
});

test('enemy spawn positions and patrol origins remain finite in all realms', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  for (let world = 0; world < 10; world++) {
    game.debug.level = world;
    game.debug.makeLevel();
    for (const enemy of game.debug.enemies) {
      assert.ok(Number.isFinite(enemy.x) && Number.isFinite(enemy.y));
      assert.ok(Number.isFinite(enemy.home) && Number.isFinite(enemy.homeY));
      assert.ok(enemy.kind >= 0 && enemy.kind <= 2);
    }
  }
});

test('world length increases in controlled steps without shrinking', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  let previous = 0;
  for (let world = 0; world < 10; world++) {
    game.debug.level = world;
    game.debug.makeLevel();
    assert.ok(game.debug.worldWidth >= previous);
    previous = game.debug.worldWidth;
  }
});

test('checkpoints reset to the world entrance when a new realm is generated', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.debug.checkpoint.x = 900;
  game.debug.checkpoint.y = 200;
  game.debug.level = 3;
  game.debug.makeLevel();
  assert.equal(game.debug.checkpoint.x, 80);
  assert.equal(game.debug.checkpoint.y, 520);
});

test('all realm hazards stay within the generated ground run bounds', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  for (let world = 0; world < 10; world++) {
    game.debug.level = world;
    game.debug.makeLevel();
    for (const hazard of game.debug.hazards) {
      assert.ok(hazard.x >= 0);
      assert.ok(hazard.x + hazard.w <= game.debug.worldWidth);
      assert.ok(hazard.w > 0 && hazard.h > 0);
    }
  }
});

test('restored world index is clamped to the ten available realms', () => {
  const record = {saveVersion:3,hasSave:true,currentWorld:900,score:0,coins:0,totalCoins:0,lives:3};
  const game = bootGame({'starbound-adventure-save':JSON.stringify(record)});
  game.debug.resumeSaved();
  assert.match(game.elements.get('world').textContent,/CELESTIAL KINGDOM/);
  assert.equal(game.debug.level,9);
});

test('restored negative scores and coin totals are bounded at zero', () => {
  const record = {saveVersion:3,hasSave:true,currentWorld:0,score:-100,coins:-2,totalCoins:-5,lives:3};
  const game = bootGame({'starbound-adventure-save':JSON.stringify(record)});
  game.debug.resumeSaved();
  assert.equal(game.debug.score,0);
  assert.equal(game.debug.coins,0);
});

test('restored player coordinates are clamped inside the generated world', () => {
  const record = {saveVersion:3,hasSave:true,currentWorld:1,score:0,coins:0,totalCoins:0,lives:3,playerX:999999,playerY:-100};
  const game = bootGame({'starbound-adventure-save':JSON.stringify(record)});
  game.debug.resumeSaved();
  assert.ok(game.debug.player.x <= game.debug.worldWidth - game.debug.player.w);
  assert.ok(game.debug.player.y >= 0);
});

test('invalid non-object primary save falls back to a valid backup', () => {
  const backup = {saveVersion:3,hasSave:true,currentWorld:1,score:99,coins:2,lives:3};
  const game = bootGame({
    'starbound-adventure-save':'[]',
    'starbound-adventure-save-backup':JSON.stringify(backup)
  });
  assert.equal(game.elements.get('continue').hidden,false);
  game.debug.resumeSaved();
  assert.equal(game.debug.score,99);
});

test('both invalid save slots safely return to the opening screen', () => {
  const game = bootGame({
    'starbound-adventure-save':'{bad',
    'starbound-adventure-save-backup':'not-json'
  });
  assert.equal(game.elements.get('continue').hidden,true);
  assert.doesNotThrow(() => game.frame());
});

test('keyboard escape opens the pause menu without advancing gameplay', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const before = game.debug.player.x;
  game.listeners.keydown({key:'Escape',preventDefault(){}});
  assert.equal(game.elements.get('menu').hidden,false);
  assert.equal(game.debug.player.x,before);
});

test('sound preference remains independent from saved adventure progress', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.elements.get('soundBtn').onclick();
  const save = JSON.parse(game.local.get('starbound-adventure-save'));
  assert.equal(game.local.get('starbound-sound'),'off');
  assert.equal(save.hasSave,true);
});

test('checkpoint recovery clears stale moving-platform attachment', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const player = game.debug.player;
  player.ground = true;
  player.platformRef = game.debug.platforms.find(p => p.moving) || null;
  player.y = 900;
  game.debug.update();
  assert.equal(player.ground,false);
  assert.equal(player.platformRef,null);
});

test('entering a realm portal advances to the next world and resets the player', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const portal = game.debug.portal;
  game.debug.player.x = portal.x;
  game.debug.player.y = portal.y;
  game.debug.player.vy = 0;
  game.debug.update();
  assert.equal(game.debug.level,1);
  assert.equal(game.debug.player.x,80);
  assert.match(game.elements.get('world').textContent,/CANDY KINGDOM/);
});

test('the final portal completes the adventure and presents the victory screen', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.debug.level = 9;
  game.debug.makeLevel();
  const portal = game.debug.portal;
  game.debug.player.x = portal.x;
  game.debug.player.y = portal.y;
  game.debug.player.vy = 0;
  game.debug.update();
  assert.equal(game.elements.get('menu').hidden,false);
  assert.match(game.elements.get('panel').innerHTML,/STARBOUND HERO/);
});

test('enemy patrols remain within their configured movement ranges', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const enemies = game.debug.enemies;
  const ranges = [48,92,68];
  for (let tick=0;tick<120;tick++) game.debug.update();
  for (const enemy of enemies) {
    assert.ok(enemy.x >= enemy.home-ranges[enemy.kind]-2);
    assert.ok(enemy.x <= enemy.home+ranges[enemy.kind]+2);
  }
});

test('temporary speed boost counts down and expires cleanly', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.debug.speedTimer=2;
  game.debug.update();
  assert.equal(game.debug.speedTimer,1);
  game.debug.update();
  assert.equal(game.debug.speedTimer,0);
});

test('temporary shield counts down and expires cleanly', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  game.debug.shieldTimer=2;
  game.debug.update();
  assert.equal(game.debug.shieldTimer,1);
  game.debug.update();
  assert.equal(game.debug.shieldTimer,0);
});

test('player horizontal speed remains capped without a speed boost', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const player = game.debug.player;
  player.vx=100;
  game.debug.update();
  assert.ok(Math.abs(player.vx)<=6);
});

test('player horizontal speed uses the higher cap during a speed boost', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const player = game.debug.player;
  game.debug.speedTimer=20;
  player.vx=100;
  game.debug.update();
  assert.ok(Math.abs(player.vx)<=8);
});

test('world arrival banner timer decreases during active play', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const before = game.debug.worldToast;
  game.debug.update();
  assert.equal(game.debug.worldToast,before-1);
});

test('saved lives are clamped to the minimum playable value', () => {
  const record={saveVersion:3,hasSave:true,currentWorld:0,score:0,coins:0,totalCoins:0,lives:-20};
  const game=bootGame({'starbound-adventure-save':JSON.stringify(record)});
  game.debug.resumeSaved();
  assert.equal(game.debug.lives,1);
});

test('player falls back to the last checkpoint without retaining velocity', () => {
  const game=bootGame();
  game.elements.get('start').onclick();
  const player=game.debug.player;
  game.debug.checkpoint.x=320;
  game.debug.checkpoint.y=440;
  player.x=700;
  player.y=1000;
  player.vy=14;
  game.debug.update();
  assert.equal(player.x,320);
  assert.equal(player.y,440);
  assert.equal(player.vy,0);
});

test('Moonlight Forest uses its handcrafted opening route and bespoke encounters', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const route = game.debug.platforms.filter(p => p.y !== 590).sort((a,b) => a.x-b.x);
  assert.equal(route.length, 27);
  assert.equal(
    JSON.stringify(route.slice(0, 5).map(p => [p.x,p.y,p.w])),
    JSON.stringify([[190,445,150],[345,405,125],[485,365,115],[625,420,160],[800,465,145]])
  );
  assert.equal(JSON.stringify(route.filter(p => p.moving).map(p => p.x)), JSON.stringify([1260,3000,3790]));
  assert.ok(game.debug.pickups.some(p => p.type === 'chest'));
  assert.ok(game.debug.pickups.some(p => p.type === 'shield'));
  assert.equal(game.debug.worldWidth, 4520);
  assert.ok(game.debug.portal.x + game.debug.portal.w <= game.debug.worldWidth);
});


test('Moonlight Forest route has conservative jump spacing and a reachable portal', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const route = game.debug.platforms.filter(p => p.y !== 590).sort((a,b) => a.x-b.x);
  assert.equal(route.length, 27);
  assert.ok(590 - route[0].y <= 160, 'opening platform is within the initial jump envelope');
  for (let i = 0; i < route.length - 1; i++) {
    const horizontalGap = route[i + 1].x - (route[i].x + route[i].w);
    const upwardRise = route[i].y - route[i + 1].y;
    assert.ok(horizontalGap >= 0 && horizontalGap <= 40, 'successive platforms remain close enough to traverse');
    assert.ok(upwardRise <= 100, 'no consecutive platform requires an excessive upward jump');
  }
  const last = route[route.length - 1];
  assert.ok(last.x <= game.debug.portal.x + game.debug.portal.w);
  assert.ok(last.x + last.w >= game.debug.portal.x);
  assert.ok(game.debug.pickups.some(p => p.type === 'star' && Math.abs(p.x - 4337.5) < 1), 'final platform carries a completion reward');
});

test('Moonlight Forest activates its authored midpoint checkpoint on landing', () => {
  const game = bootGame();
  game.elements.get('start').onclick();
  const platform = game.debug.platforms.find(p => p.checkpoint);
  assert.ok(platform, 'the midpoint checkpoint is part of the authored route');
  const player = game.debug.player;
  player.x = platform.x + 20;
  player.y = platform.y - player.h - 2;
  player.vy = 3;
  player.ground = false;
  game.debug.update();
  assert.equal(player.ground, true);
  assert.equal(game.debug.checkpoint.x, player.x);
  assert.equal(game.debug.checkpoint.y, platform.y - player.h);
});


test('arcade home menu exposes all six actions and has no text-heavy landing panel', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  for (const action of ['START GAME','NEW GAME','LOAD GAME','OPTIONS','INSTRUCTIONS','QUIT GAME']) assert.ok(html.includes(action));
  assert.ok(html.includes('WORLD SELECT'));
  assert.ok(html.includes('locked'));
  assert.ok(html.includes('id="panel"></div>'));
});



test('hidden game overlays are actually removed by CSS and the start transition reveals gameplay', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  assert.ok(html.includes('#menu[hidden]{display:none!important}'));
  assert.ok(html.includes('#hud[hidden],#abilities[hidden]{display:none!important}'));
  assert.ok(html.includes('max-height:calc(100dvh - 16px)'));
  const game = bootGame();
  game.elements.get('start').onclick();
  assert.equal(game.elements.get('menu').hidden, true);
  assert.equal(game.elements.get('hud').hidden, false);
  assert.equal(game.elements.get('pauseBtn').style.display, 'block');
  assert.doesNotThrow(() => game.frame());
});

test('mobile opening screen never scrolls and gameplay reapplies its canvas viewport transform', () => {
  const html = fs.readFileSync('www/index.html', 'utf8');
  assert.match(html, /#menu\\{[^}]*overflow:hidden/);
  assert.match(html, /#panel\\{[^}]*overflow:hidden/);
  assert.match(html, /function draw\\(\\)\\{const d=Math\\.min\\(devicePixelRatio\\|\\|1,2\\);ctx\\.setTransform/);
  assert.match(html, /function loop\\(\\)\\{update\\(\\);draw\\(\\);requestAnimationFrame\\(loop\\)\\}/);
  const game = bootGame();
  game.elements.get('start').onclick();
  assert.equal(game.elements.get('pauseBtn').style.display, 'block');
  assert.equal(game.elements.get('hud').hidden, false);
  assert.doesNotThrow(() => game.frame());
});

test('arcade menu navigates to world select and only Moonlight Forest is initially unlocked', () => {
 const game=bootGame();
 assert.equal(typeof game.elements.get('start').onclick,'function');
 game.elements.get('start').onclick();
 assert.equal(game.elements.get('level0').disabled,false);
 for(let i=1;i<10;i++) assert.equal(game.elements.get('level'+i).disabled,true);
 assert.equal(game.elements.get('backHome').textContent,'BACK');
});
test('load game is disabled without a saved adventure',()=>{const game=bootGame();game.elements.get('loadGame');game.debug;game.elements.get('start').onclick();game.elements.get('backHome').onclick();assert.equal(game.elements.get('loadGame').disabled,true)});
test('new game confirmation protects an existing save',()=>{const record={hasSave:true,unlockedWorld:0};const game=bootGame({'starbound-adventure-save':JSON.stringify(record)});game.elements.get('newGame').onclick();assert.equal(typeof game.elements.get('confirmNewGame').onclick,'function');assert.equal(game.elements.get('cancelNewGame').textContent,'CANCEL')});
test('portal completion unlocks the next level without loading an unfinished world',()=>{const game=bootGame();game.elements.get('start').onclick();const player=game.debug.player,portal=game.debug.portal;player.x=portal.x;player.y=portal.y;game.debug.update();assert.equal(game.debug.level,0);assert.equal(game.elements.get('level1').disabled,false);assert.equal(game.elements.get('level2').disabled,true)});
