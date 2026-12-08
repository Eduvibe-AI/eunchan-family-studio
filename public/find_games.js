// ============================================================================
// 🔍 찾아라 탐정단: 숨은 낱말 · 숨은 그림 · 다른 그림 · 숫자 순서 찾기
// 문제는 모두 그때그때 새로 만들어집니다 (그림은 이모지 + SVG).
// EduApp.prototype을 확장하고, switchTab('find')에서 화면을 그립니다.
// ============================================================================
(function () {
  if (typeof EduApp === 'undefined') return;

  var CHILDREN = [
    { id: 'eunchan', name: '은찬이', icon: '👦', level: 'normal' },
    { id: 'eunwoo', name: '은우', icon: '👶', level: 'easy' }
  ];
  var LEVELS = [
    { id: 'easy', label: '🌱 쉬움' },
    { id: 'normal', label: '🌿 보통' },
    { id: 'hard', label: '🌳 어려움' }
  ];
  var GAME_NAMES = { word: '숨은 낱말 찾기', hidden: '숨은 그림 찾기', diff: '다른 그림 찾기', number: '숫자 순서 찾기' };
  var STATS_KEY = 'find_stats_v1';

  // ---- 공용 도우미 ----------------------------------------------------------
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(arr) { return arr[rnd(arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmtTime(sec) { var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  var WORD_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'];
  var PASTELS = ['#fee2e2', '#ffedd5', '#fef9c3', '#dcfce7', '#cffafe', '#dbeafe', '#ede9fe', '#fce7f3', '#e0e7ff', '#f5f5f4'];

  // ---- 1. 숨은 낱말 데이터 ---------------------------------------------------
  var WORD_THEMES = {
    animal: { label: '🐾 동물', words: [['사자', '🦁'], ['토끼', '🐰'], ['기린', '🦒'], ['여우', '🦊'], ['돼지', '🐷'], ['오리', '🦆'], ['하마', '🦛'], ['낙타', '🐫'], ['판다', '🐼'], ['고래', '🐳'], ['문어', '🐙'], ['상어', '🦈'], ['나비', '🦋'], ['개미', '🐜'], ['꿀벌', '🐝'], ['호랑이', '🐯'], ['코끼리', '🐘'], ['원숭이', '🐵'], ['강아지', '🐶'], ['고양이', '🐱'], ['거북이', '🐢'], ['다람쥐', '🐿️'], ['펭귄', '🐧'], ['악어', '🐊']] },
    food: { label: '🍎 먹거리', words: [['사과', '🍎'], ['포도', '🍇'], ['딸기', '🍓'], ['수박', '🍉'], ['레몬', '🍋'], ['체리', '🍒'], ['우유', '🥛'], ['피자', '🍕'], ['당근', '🥕'], ['오이', '🥒'], ['감자', '🥔'], ['버섯', '🍄'], ['사탕', '🍬'], ['쿠키', '🍪'], ['바나나', '🍌'], ['복숭아', '🍑'], ['옥수수', '🌽'], ['토마토', '🍅'], ['케이크', '🍰'], ['햄버거', '🍔'], ['김밥', '🍙'], ['달걀', '🥚']] },
    ride: { label: '🚗 탈것', words: [['기차', '🚂'], ['버스', '🚌'], ['택시', '🚕'], ['트럭', '🚚'], ['로켓', '🚀'], ['자동차', '🚗'], ['자전거', '🚲'], ['비행기', '✈️'], ['구급차', '🚑'], ['소방차', '🚒'], ['경찰차', '🚓'], ['오토바이', '🏍️'], ['배', '🚢'], ['요트', '⛵'], ['썰매', '🛷'], ['킥보드', '🛴']] },
    thing: { label: '🎒 물건', words: [['연필', '✏️'], ['가방', '🎒'], ['의자', '🪑'], ['시계', '⏰'], ['안경', '👓'], ['모자', '🧢'], ['장갑', '🧤'], ['양말', '🧦'], ['열쇠', '🔑'], ['우산', '☂️'], ['공책', '📒'], ['가위', '✂️'], ['풍선', '🎈'], ['선물', '🎁'], ['로봇', '🤖'], ['인형', '🧸'], ['거울', '🪞'], ['단추', '🔘'], ['크레파스', '🖍️'], ['지우개', '🧽'], ['망원경', '🔭'], ['바구니', '🧺']] },
    nature: { label: '🌈 자연', words: [['구름', '☁️'], ['태양', '☀️'], ['바다', '🌊'], ['나무', '🌳'], ['번개', '⚡'], ['화산', '🌋'], ['달님', '🌙'], ['별빛', '⭐'], ['단풍', '🍁'], ['새싹', '🌱'], ['선인장', '🌵'], ['무지개', '🌈'], ['눈사람', '⛄'], ['해바라기', '🌻'], ['튤립', '🌷'], ['지구', '🌍'], ['폭포', '🏞️'], ['조개', '🐚']] }
  };
  var FILLER = '가나다라마바사아자차카타파하고노도로모보소오조초코토포호구누두루무부수우주추쿠투푸후기니디리미비시이지치키티피히강산물불달별꽃새눈비해곰말개소닭쥐밤콩떡국밥빵';
  var WORD_LEVEL = {
    easy: { size: 5, count: 3, maxLen: 2, dirs: [[0, 1]] },
    normal: { size: 7, count: 5, maxLen: 3, dirs: [[0, 1], [1, 0]] },
    hard: { size: 9, count: 7, maxLen: 4, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]] }
  };

  function makeWordPuzzle(level, themeId) {
    var cfg = WORD_LEVEL[level];
    var pool = [];
    var themeIds = themeId === 'mix' ? Object.keys(WORD_THEMES) : [themeId];
    themeIds.forEach(function (t) {
      WORD_THEMES[t].words.forEach(function (w) {
        var len = Array.from(w[0]).length;
        if (len >= 2 && len <= cfg.maxLen) pool.push({ word: w[0], emoji: w[1] });
      });
    });
    for (var attempt = 0; attempt < 300; attempt++) {
      var grid = [];
      for (var r = 0; r < cfg.size; r++) { grid.push([]); for (var c = 0; c < cfg.size; c++) grid[r].push(''); }
      var chosen = shuffle(pool);
      var placed = [];
      for (var k = 0; k < chosen.length && placed.length < cfg.count; k++) {
        var item = chosen[k];
        if (placed.some(function (p) { return p.word === item.word; })) continue;
        var chars = Array.from(item.word);
        var ok = false;
        for (var tries = 0; tries < 80 && !ok; tries++) {
          var d = pick(cfg.dirs);
          var r0 = rnd(cfg.size), c0 = rnd(cfg.size);
          var rEnd = r0 + d[0] * (chars.length - 1), cEnd = c0 + d[1] * (chars.length - 1);
          if (rEnd < 0 || rEnd >= cfg.size || cEnd < 0 || cEnd >= cfg.size) continue;
          var fits = true;
          for (var i = 0; i < chars.length; i++) {
            var cell = grid[r0 + d[0] * i][c0 + d[1] * i];
            if (cell && cell !== chars[i]) { fits = false; break; }
          }
          if (!fits) continue;
          var cells = [];
          for (i = 0; i < chars.length; i++) {
            grid[r0 + d[0] * i][c0 + d[1] * i] = chars[i];
            cells.push([r0 + d[0] * i, c0 + d[1] * i]);
          }
          placed.push({ word: item.word, emoji: item.emoji, cells: cells, found: false, color: WORD_COLORS[placed.length % WORD_COLORS.length] });
          ok = true;
        }
      }
      if (placed.length < cfg.count) continue;
      // 빈칸 채우기: 단어 글자를 조금 섞어 헷갈리게
      var wordChars = [];
      placed.forEach(function (p) { wordChars = wordChars.concat(Array.from(p.word)); });
      var fill = Array.from(FILLER);
      for (r = 0; r < cfg.size; r++) for (c = 0; c < cfg.size; c++) {
        if (!grid[r][c]) grid[r][c] = (level !== 'easy' && Math.random() < 0.18) ? pick(wordChars) : pick(fill);
      }
      // 같은 단어가 우연히 한 번 더 생기면 다시 만들기
      if (hasDuplicateWord(grid, placed, cfg)) continue;
      return { grid: grid, words: placed, size: cfg.size };
    }
    return null;
  }

  function hasDuplicateWord(grid, placed, cfg) {
    var n = cfg.size;
    var dirs = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
    for (var w = 0; w < placed.length; w++) {
      var chars = Array.from(placed[w].word), count = 0;
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) for (var d = 0; d < dirs.length; d++) {
        var ok = true;
        for (var i = 0; i < chars.length; i++) {
          var rr = r + dirs[d][0] * i, cc = c + dirs[d][1] * i;
          if (rr < 0 || rr >= n || cc < 0 || cc >= n || grid[rr][cc] !== chars[i]) { ok = false; break; }
        }
        if (ok) count++;
      }
      if (count > 1) return true;
    }
    return false;
  }

  // ---- 2. 숨은 그림 데이터 ---------------------------------------------------
  var SCENES = {
    forest: { label: '🌳 숲', bg: ['#bae6fd', '#bbf7d0', '#4ade80'], clutter: ['🌳', '🌲', '🌿', '🍀', '🌼', '🌷', '🍄', '🪨', '🌾', '🌻', '🐞', '🐌', '🦔', '🐿️'] },
    sea: { label: '🌊 바다', bg: ['#7dd3fc', '#38bdf8', '#0369a1'], clutter: ['🐠', '🐟', '🐡', '🐚', '🪸', '🐙', '🦀', '🐬', '🫧', '🪼', '🐳', '🦑', '🌿'] },
    space: { label: '🚀 우주', bg: ['#1e1b4b', '#312e81', '#0f172a'], clutter: ['⭐', '🌟', '✨', '🪐', '🌙', '☄️', '🛸', '🌍', '🚀', '👽', '🛰️'] },
    town: { label: '🏘️ 마을', bg: ['#e0f2fe', '#fde68a', '#d6d3d1'], clutter: ['🏠', '🏡', '🌳', '🚗', '🚌', '🏪', '🌷', '🚦', '⛲', '🐕', '🚲', '🏫', '🌸'] }
  };
  var TARGETS = [['🔑', '열쇠'], ['✏️', '연필'], ['🧦', '양말'], ['🎈', '풍선'], ['🍌', '바나나'], ['⏰', '시계'], ['👓', '안경'], ['🧢', '모자'], ['🎁', '선물'], ['🧸', '곰인형'], ['🍎', '사과'], ['🥕', '당근'], ['🔔', '종'], ['⚽', '축구공'], ['🎺', '나팔'], ['🖍️', '크레파스'], ['🪁', '연'], ['🍦', '아이스크림'], ['🦴', '뼈다귀'], ['🧲', '자석'], ['🥄', '숟가락'], ['🎩', '마술 모자'], ['👟', '운동화'], ['🍩', '도넛'], ['🧤', '장갑'], ['📌', '압정'], ['🪀', '요요'], ['🍭', '막대사탕']];
  var HIDDEN_LEVEL = {
    easy: { targets: 3, tSize: 42, rot: 0, clutter: 16, cSize: [30, 46], opacity: 1, onTop: true },
    normal: { targets: 5, tSize: 30, rot: 45, clutter: 36, cSize: [24, 44], opacity: 1, onTop: false },
    hard: { targets: 8, tSize: 22, rot: 180, clutter: 64, cSize: [20, 42], opacity: 0.8, onTop: false }
  };
  var W = 400, H = 300;

  function makeHiddenPuzzle(level, sceneId) {
    var cfg = HIDDEN_LEVEL[level];
    var scene = SCENES[sceneId];
    var targets = [];
    var picks = shuffle(TARGETS).slice(0, cfg.targets);
    picks.forEach(function (t) {
      var pos = null;
      for (var i = 0; i < 200; i++) {
        var p = { x: 24 + Math.random() * (W - 48), y: 24 + Math.random() * (H - 48) };
        if (targets.every(function (o) { return dist(o, p) > cfg.tSize * 1.6; })) { pos = p; break; }
      }
      if (!pos) pos = { x: 24 + Math.random() * (W - 48), y: 24 + Math.random() * (H - 48) };
      targets.push({ emoji: t[0], name: t[1], x: pos.x, y: pos.y, size: cfg.tSize, rot: cfg.rot ? (Math.random() * 2 - 1) * cfg.rot : 0, found: false });
    });
    var clutter = [];
    for (var n = 0; n < cfg.clutter; n++) {
      var size = cfg.cSize[0] + Math.random() * (cfg.cSize[1] - cfg.cSize[0]);
      for (var j = 0; j < 60; j++) {
        var c = { x: 10 + Math.random() * (W - 20), y: 10 + Math.random() * (H - 20) };
        // 찾을 그림을 완전히 덮지 않게 거리 두기
        if (targets.every(function (o) { return dist(o, c) > (o.size + size) * 0.5; })) {
          clutter.push({ emoji: pick(scene.clutter), x: c.x, y: c.y, size: size, rot: (Math.random() * 2 - 1) * 25 });
          break;
        }
      }
    }
    return { scene: sceneId, targets: targets, clutter: clutter, misses: [], onTop: cfg.onTop, opacity: cfg.opacity };
  }

  function sceneBg(sceneId, id) {
    var s = SCENES[sceneId];
    return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + s.bg[0] + '"/><stop offset="0.55" stop-color="' + s.bg[1] + '"/><stop offset="1" stop-color="' + s.bg[2] + '"/>' +
      '</linearGradient></defs><rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#' + id + ')"/>';
  }
  function emojiText(o, extra) {
    var t = 'translate(' + o.x.toFixed(1) + ' ' + o.y.toFixed(1) + ')' + (o.rot ? ' rotate(' + o.rot.toFixed(0) + ')' : '') + (o.scale && o.scale !== 1 ? ' scale(' + o.scale + ')' : '');
    return '<text transform="' + t + '" font-size="' + o.size.toFixed(1) + '" text-anchor="middle" dominant-baseline="central"' + (extra || '') + '>' + o.emoji + '</text>';
  }

  // ---- 3. 다른 그림 데이터 ---------------------------------------------------
  var DIFF_SCENES = {
    park: { label: '🌳 공원', bg: ['#bae6fd', '#dcfce7', '#86efac'], items: ['🌳', '🌷', '🐶', '🐱', '☀️', '☁️', '🚲', '🎈', '🦋', '🐦', '🌻', '🍄', '🐝', '🏠', '⛲', '🐞', '🌼', '🪁'] },
    kitchen: { label: '🍳 부엌', bg: ['#fff7ed', '#fde68a', '#fdba74'], items: ['🍎', '🍌', '🥕', '🍞', '🥛', '🧀', '🍳', '🥄', '🍇', '🧁', '🍩', '🥚', '🍓', '🫖', '🍋', '🥦', '🍪', '🧂'] },
    sea: { label: '🌊 바다', bg: ['#7dd3fc', '#38bdf8', '#0284c7'], items: ['🐠', '🐟', '🐡', '🐙', '🦀', '🐬', '🐳', '🐚', '🪸', '⛵', '🦈', '🐢', '🦑', '⚓', '🪼', '🦞', '🌊', '🏝️'] },
    toy: { label: '🧸 장난감', bg: ['#fdf4ff', '#f5d0fe', '#e9d5ff'], items: ['🧸', '🤖', '🚗', '🪀', '🎲', '🧩', '🪁', '⚽', '🎺', '🥁', '🚂', '🎨', '🖍️', '🛴', '🎈', '🪅', '🏀', '🚀'] }
  };
  var DIFF_LEVEL = {
    easy: { diffs: 3, items: 8, size: [44, 56] },
    normal: { diffs: 5, items: 13, size: [34, 46] },
    hard: { diffs: 7, items: 15, size: [28, 40] }
  };
  var NO_TURN = ['🦋', '🐞', '🧩', '🪀', '🎨', '🪸', '🦀', '🐙', '⚓', '☁️', '☀️', '🍩', '🎲', '⚽', '🏀', '🫧', '🌼', '🌻', '🍪', '🧀', '🌊', '🪅', '🍞', '🥚', '🧁', '🐚'];
  var DIFF_TYPE_NAMES = { remove: '없어졌어요', add: '새로 생겼어요', swap: '다른 것으로 바뀌었어요', big: '커졌어요', turn: '거꾸로 됐어요', move: '자리가 옮겨졌어요' };

  function makeDiffPuzzle(level, sceneId) {
    var cfg = DIFF_LEVEL[level];
    var scene = DIFF_SCENES[sceneId];
    var pool = shuffle(scene.items);
    var items = [];
    var minD = cfg.size[1] * 1.05;
    for (var n = 0; n < cfg.items && n < pool.length; n++) {
      for (var j = 0; j < 150; j++) {
        var size = cfg.size[0] + Math.random() * (cfg.size[1] - cfg.size[0]);
        var p = { x: 30 + Math.random() * (W - 60), y: 30 + Math.random() * (H - 60) };
        if (items.every(function (o) { return dist(o, p) > minD; })) {
          items.push({ emoji: pool[n], x: p.x, y: p.y, size: size, rot: 0, scale: 1 });
          break;
        }
      }
    }
    var right = items.map(function (o) { return Object.assign({}, o); });
    var spare = pool.slice(cfg.items);
    var types = ['remove', 'swap', 'big', 'turn', 'add', 'move'];
    var diffs = [];
    var idxs = shuffle(items.map(function (_, i) { return i; }));
    var ti = rnd(types.length), ptr = 0, guard = 0;
    function freeSpot() {
      for (var a = 0; a < 80; a++) {
        var z = { x: 30 + Math.random() * (W - 60), y: 30 + Math.random() * (H - 60) };
        if (items.every(function (it) { return dist(it, z) > minD; }) && right.every(function (it) { return dist(it, z) > minD; }) && diffs.every(function (d) { return dist(d, z) > minD && (d.x2 === undefined || dist({ x: d.x2, y: d.y2 }, z) > minD); })) return z;
      }
      return null;
    }
    while (diffs.length < cfg.diffs && guard++ < 100) {
      var type = types[(ti + diffs.length) % types.length];
      if (type === 'add') {
        var spot = freeSpot();
        if (spot && spare.length) {
          var size2 = cfg.size[0] + Math.random() * (cfg.size[1] - cfg.size[0]);
          right.push({ emoji: spare.shift(), x: spot.x, y: spot.y, size: size2, rot: 0, scale: 1 });
          diffs.push({ x: spot.x, y: spot.y, r: size2 * 0.75, type: 'add', found: false });
          continue;
        }
        type = 'big';
      }
      if (ptr >= idxs.length) break;
      var o = right[idxs[ptr++]];
      if (type === 'swap' && !spare.length) type = 'big';
      if (type === 'turn' && NO_TURN.indexOf(o.emoji) >= 0) type = 'big';
      if (type === 'move') {
        var moved = freeSpot();
        if (!moved) type = 'big';
        else {
          // 왼쪽의 원래 자리와 오른쪽의 새 자리를 하나의 차이로 묶음
          diffs.push({ x: o.x, y: o.y, r: o.size * 0.75, x2: moved.x, y2: moved.y, type: 'move', found: false });
          o.x = moved.x; o.y = moved.y;
          continue;
        }
      }
      if (type === 'remove') o.hidden = true;
      else if (type === 'swap') o.emoji = spare.shift();
      else if (type === 'big') o.scale = 1.6;
      else if (type === 'turn') o.rot = 180;
      diffs.push({ x: o.x, y: o.y, r: o.size * (type === 'big' ? 0.95 : 0.78), type: type, found: false });
    }
    return { scene: sceneId, left: items, right: right, diffs: diffs, misses: [] };
  }

  // ---- 4. 숫자 순서 ----------------------------------------------------------
  var NUMBER_LEVEL = { easy: { n: 3 }, normal: { n: 4 }, hard: { n: 5 } };
  function makeNumberPuzzle(level) {
    var n = NUMBER_LEVEL[level].n;
    var nums = shuffle(Array.from({ length: n * n }, function (_, i) { return i + 1; }));
    return {
      n: n,
      cells: nums.map(function (v) { return { v: v, color: pick(PASTELS), size: level === 'hard' ? 0.75 + Math.random() * 0.45 : 1 }; }),
      next: 1
    };
  }

  // ---- 상태 -----------------------------------------------------------------
  EduApp.prototype.fdState = function () {
    if (!this._fd) {
      var child = this.currentProfile === 'eunwoo' ? 'eunwoo' : 'eunchan';
      var meta = CHILDREN.filter(function (c) { return c.id === child; })[0];
      this._fd = {
        game: 'word', child: child, level: meta.level,
        wordTheme: 'mix', hiddenScene: 'forest', diffScene: 'park',
        puzzle: null, startedAt: 0, elapsed: 0, hints: 0, misses: 0, done: false, timer: null,
        wordSel: null
      };
    }
    return this._fd;
  };

  function loadStats() { try { return JSON.parse(localStorage.getItem(STATS_KEY)) || {}; } catch (e) { return {}; } }
  function saveStats(s) { try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) {} }

  EduApp.prototype.fdNewPuzzle = function () {
    var st = this.fdState();
    if (st.game === 'word') st.puzzle = makeWordPuzzle(st.level, st.wordTheme);
    else if (st.game === 'hidden') st.puzzle = makeHiddenPuzzle(st.level, st.hiddenScene);
    else if (st.game === 'diff') st.puzzle = makeDiffPuzzle(st.level, st.diffScene);
    else st.puzzle = makeNumberPuzzle(st.level);
    st.hints = 0; st.misses = 0; st.done = false; st.wordSel = null;
    st.startedAt = Date.now(); st.elapsed = 0;
    this.fdStartTimer();
  };

  EduApp.prototype.fdStartTimer = function () {
    var st = this.fdState();
    if (st.timer) clearInterval(st.timer);
    st.timer = setInterval(function () {
      if (st.done) return;
      st.elapsed = Math.floor((Date.now() - st.startedAt) / 1000);
      var el = document.getElementById('fdTimer');
      if (el) el.textContent = '⏱️ ' + fmtTime(st.elapsed);
      else { clearInterval(st.timer); st.timer = null; }
    }, 500);
  };

  EduApp.prototype.fdStopTimer = function () {
    var st = this._fd;
    if (st && st.timer) { clearInterval(st.timer); st.timer = null; }
  };

  // ---- 화면 그리기 ----------------------------------------------------------
  EduApp.prototype.renderFind = function () {
    var root = document.getElementById('findRoot');
    if (!root) return;
    var st = this.fdState();
    if (!st.puzzle) this.fdNewPuzzle();
    else if (!st.timer && !st.done) { st.startedAt = Date.now() - st.elapsed * 1000; this.fdStartTimer(); }

    document.querySelectorAll('.fd-subnav-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-fdgame') === st.game);
    });

    var html = this.fdControlsHtml();
    html += '<div class="fd-board">' + this.fdStatusHtml() + '<div id="fdBody">' + this.fdBodyHtml() + '</div></div>';
    html += '<div id="fdDoneBox">' + (st.done ? this.fdDoneHtml() : '') + '</div>';
    html += this.fdRecordHtml();
    root.innerHTML = html;
    this.fdBind();
  };

  EduApp.prototype.fdControlsHtml = function () {
    var st = this.fdState();
    var h = '<div class="fd-controls"><div class="fd-ctrl-group"><span class="fd-ctrl-label">탐정</span>';
    CHILDREN.forEach(function (c) {
      h += '<button type="button" class="fd-pill' + (st.child === c.id ? ' active' : '') + '" onclick="app.fdSelectChild(\'' + c.id + '\')">' + c.icon + ' ' + c.name + '</button>';
    });
    h += '</div><div class="fd-ctrl-group"><span class="fd-ctrl-label">난이도</span>';
    LEVELS.forEach(function (l) {
      h += '<button type="button" class="fd-pill' + (st.level === l.id ? ' active' : '') + '" onclick="app.fdSelectLevel(\'' + l.id + '\')">' + l.label + '</button>';
    });
    h += '</div>';
    var opts = null, cur = null, key = null;
    if (st.game === 'word') { key = 'wordTheme'; cur = st.wordTheme; opts = [['mix', '🎲 모두 섞기']].concat(Object.keys(WORD_THEMES).map(function (k) { return [k, WORD_THEMES[k].label]; })); }
    if (st.game === 'hidden') { key = 'hiddenScene'; cur = st.hiddenScene; opts = Object.keys(SCENES).map(function (k) { return [k, SCENES[k].label]; }); }
    if (st.game === 'diff') { key = 'diffScene'; cur = st.diffScene; opts = Object.keys(DIFF_SCENES).map(function (k) { return [k, DIFF_SCENES[k].label]; }); }
    if (opts) {
      h += '<div class="fd-ctrl-group"><span class="fd-ctrl-label">' + (st.game === 'word' ? '주제' : '장소') + '</span><select class="fd-select" aria-label="주제 고르기" onchange="app.fdSelectTheme(\'' + key + '\', this.value)">';
      opts.forEach(function (o) { h += '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>'; });
      h += '</select></div>';
    }
    return h + '</div>';
  };

  EduApp.prototype.fdProgress = function () {
    var st = this.fdState(), p = st.puzzle;
    if (!p) return [0, 0];
    if (st.game === 'word') return [p.words.filter(function (w) { return w.found; }).length, p.words.length];
    if (st.game === 'hidden') return [p.targets.filter(function (t) { return t.found; }).length, p.targets.length];
    if (st.game === 'diff') return [p.diffs.filter(function (d) { return d.found; }).length, p.diffs.length];
    return [p.next - 1, p.n * p.n];
  };

  EduApp.prototype.fdStatusHtml = function () {
    var st = this.fdState();
    var pr = this.fdProgress();
    var guide = {
      word: '글자판에서 단어를 찾아 첫 글자부터 끝 글자까지 손가락으로 쓸어 보세요. 첫 글자와 끝 글자를 차례로 눌러도 돼요.',
      hidden: '그림 속에 숨은 물건을 찾아 눌러 보세요. 아래 목록에 있는 것들이 숨어 있어요.',
      diff: '두 그림에서 다른 곳을 찾아 아무 쪽이나 눌러 보세요.',
      number: '1부터 차례대로 숫자를 눌러 보세요. 빠르게 찾을수록 좋아요!'
    }[st.game];
    return '<div class="fd-status"><div class="fd-status-left">' +
      '<span class="fd-chip blue">🔍 ' + GAME_NAMES[st.game] + '</span>' +
      '<span class="fd-chip green" id="fdCount">찾음 ' + pr[0] + ' / ' + pr[1] + '</span>' +
      '<span class="fd-chip" id="fdTimer">⏱️ ' + fmtTime(st.elapsed) + '</span>' +
      '</div><div class="fd-btns">' +
      '<button type="button" class="fd-btn hint" onclick="app.fdHint()"' + (st.done ? ' disabled' : '') + '>💡 힌트</button>' +
      (st.game === 'word' ? '<button type="button" class="fd-btn" onclick="app.fdPrintWord()">🖨️ 인쇄</button>' : '') +
      '<button type="button" class="fd-btn primary" onclick="app.fdRestart()">🔄 새 문제</button>' +
      '</div></div><p class="fd-guide">' + guide + '</p>';
  };

  EduApp.prototype.fdBodyHtml = function () {
    var st = this.fdState(), p = st.puzzle;
    if (!p) return '<p class="fd-empty">문제를 만들지 못했어요. 새 문제를 눌러 주세요.</p>';
    if (st.game === 'word') return wordBodyHtml(p);
    if (st.game === 'hidden') return hiddenBodyHtml(p);
    if (st.game === 'diff') return diffBodyHtml(p);
    return numberBodyHtml(p);
  };

  function wordBodyHtml(p) {
    var foundMap = {};
    p.words.forEach(function (w) { if (w.found) w.cells.forEach(function (c) { foundMap[c[0] + '_' + c[1]] = w.color; }); });
    var h = '<div class="fd-word-wrap"><div class="fd-grid' + (p.size >= 9 ? ' size-lg' : '') + '" id="fdGrid" style="grid-template-columns:repeat(' + p.size + ',1fr)">';
    for (var r = 0; r < p.size; r++) for (var c = 0; c < p.size; c++) {
      var col = foundMap[r + '_' + c];
      h += '<div class="fd-cell' + (col ? ' found' : '') + '" data-r="' + r + '" data-c="' + c + '"' + (col ? ' style="background:' + col + '"' : '') + '>' + esc(p.grid[r][c]) + '</div>';
    }
    h += '</div><div class="fd-wordlist">';
    p.words.forEach(function (w, i) {
      h += '<div class="fd-word' + (w.found ? ' done' : '') + '" id="fdWord' + i + '"><span class="em">' + w.emoji + '</span>' + esc(w.word) + '</div>';
    });
    return h + '</div></div>';
  }

  function hiddenBodyHtml(p) {
    var h = '<svg class="fd-scene" id="fdScene" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="숨은 그림 장면">' + sceneBg(p.scene, 'fdBgH');
    var tHtml = '', cHtml = '';
    p.targets.forEach(function (t) { tHtml += emojiText(t, ' opacity="' + p.opacity + '" pointer-events="none"'); });
    p.clutter.forEach(function (c) { cHtml += emojiText(c, ' pointer-events="none"'); });
    h += p.onTop ? cHtml + tHtml : tHtml + cHtml;
    h += '<g id="fdMarks">' + hiddenMarks(p) + '</g></svg>';
    h += '<div class="fd-targets">';
    p.targets.forEach(function (t) {
      h += '<span class="fd-target' + (t.found ? ' done' : '') + '"><span class="em">' + t.emoji + '</span>' + (t.found ? '✔ ' : '') + esc(t.name) + '</span>';
    });
    return h + '</div>';
  }
  function hiddenMarks(p) {
    var m = '';
    p.targets.forEach(function (t) { if (t.found) m += '<circle class="fd-ring" cx="' + t.x.toFixed(1) + '" cy="' + t.y.toFixed(1) + '" r="' + (t.size * 0.75).toFixed(1) + '"/>'; });
    p.misses.forEach(function (x) { m += '<text class="fd-miss" x="' + x.x.toFixed(1) + '" y="' + x.y.toFixed(1) + '" font-size="18" text-anchor="middle" dominant-baseline="central">✕</text>'; });
    return m;
  }

  function diffPanel(p, side) {
    var items = side === 'L' ? p.left : p.right;
    var h = '<svg class="fd-scene" data-side="' + side + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (side === 'L' ? '왼쪽' : '오른쪽') + ' 그림">' + sceneBgDiff(p.scene, 'fdBgD' + side);
    items.forEach(function (o) { if (!o.hidden) h += emojiText(o, ' pointer-events="none"'); });
    h += '<g class="fd-marks">' + diffMarks(p, side) + '</g></svg>';
    return h;
  }
  function sceneBgDiff(sceneId, id) {
    var s = DIFF_SCENES[sceneId];
    return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.bg[0] + '"/><stop offset="0.6" stop-color="' + s.bg[1] + '"/><stop offset="1" stop-color="' + s.bg[2] + '"/></linearGradient></defs><rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#' + id + ')"/>';
  }
  function diffMarks(p, side) {
    var m = '';
    p.diffs.forEach(function (d) {
      if (!d.found) return;
      m += '<circle class="fd-ring" cx="' + d.x.toFixed(1) + '" cy="' + d.y.toFixed(1) + '" r="' + d.r.toFixed(1) + '"/>';
      if (d.type === 'move') m += '<circle class="fd-ring" cx="' + d.x2.toFixed(1) + '" cy="' + d.y2.toFixed(1) + '" r="' + d.r.toFixed(1) + '"/>';
    });
    p.misses.forEach(function (x) { if (x.side === side) m += '<text class="fd-miss" x="' + x.x.toFixed(1) + '" y="' + x.y.toFixed(1) + '" font-size="18" text-anchor="middle" dominant-baseline="central">✕</text>'; });
    return m;
  }
  function diffBodyHtml(p) {
    var found = p.diffs.filter(function (d) { return d.found; });
    var h = '<div class="fd-diff-wrap"><div><div class="fd-panel-label">🅰️ 왼쪽 그림</div>' + diffPanel(p, 'L') + '</div><div><div class="fd-panel-label">🅱️ 오른쪽 그림</div>' + diffPanel(p, 'R') + '</div></div>';
    h += '<div class="fd-targets" id="fdDiffList">';
    p.diffs.forEach(function (d, i) {
      h += '<span class="fd-target' + (d.found ? ' done' : '') + '">' + (d.found ? '✔ ' + DIFF_TYPE_NAMES[d.type] : '❓ ' + (i + 1) + '번') + '</span>';
    });
    return h + '</div>' + (found.length ? '' : '');
  }

  function numberBodyHtml(p) {
    var h = '<div class="fd-next" id="fdNext">' + (p.next <= p.n * p.n ? '찾을 숫자: <b>' + p.next + '</b>' : '다 찾았어요!') + '</div>';
    h += '<div class="fd-num-grid" style="grid-template-columns:repeat(' + p.n + ',1fr)">';
    p.cells.forEach(function (c, i) {
      var done = c.v < p.next;
      h += '<button type="button" class="fd-num' + (done ? ' done' : '') + '" data-i="' + i + '" style="background:' + c.color + ';' + (c.size !== 1 ? 'font-size:calc(clamp(18px,6vw,34px)*' + c.size.toFixed(2) + ')' : '') + '" onclick="app.fdTapNumber(' + i + ', this)">' + c.v + '</button>';
    });
    return h + '</div>';
  }

  EduApp.prototype.fdDoneHtml = function () {
    var st = this.fdState();
    var stars = st.hints === 0 && st.misses <= 2 ? 3 : (st.hints <= 1 && st.misses <= 6 ? 2 : 1);
    st.lastStars = stars;
    var childMeta = CHILDREN.filter(function (c) { return c.id === st.child; })[0];
    var best = (loadStats()[st.child] || {}).best || {};
    var bestKey = st.game + '_' + st.level;
    return '<div class="fd-done"><div class="fd-stars">' + '⭐'.repeat(stars) + '☆'.repeat(3 - stars) + '</div>' +
      '<h3>🎉 ' + childMeta.name + ' 탐정, 다 찾았어요!</h3>' +
      '<p>걸린 시간 ' + fmtTime(st.elapsed) + ' · 힌트 ' + st.hints + '번 · 잘못 누름 ' + st.misses + '번' + (best[bestKey] !== undefined ? ' · 최고 기록 ' + fmtTime(best[bestKey]) : '') + '</p>' +
      '<button type="button" class="fd-btn primary" onclick="app.fdRestart()">🔄 새 문제 풀기</button></div>';
  };

  EduApp.prototype.fdRecordHtml = function () {
    var st = this.fdState();
    var s = loadStats()[st.child];
    if (!s) return '';
    var clears = s.clears || {};
    var total = 0;
    Object.keys(clears).forEach(function (k) { total += clears[k]; });
    var childMeta = CHILDREN.filter(function (c) { return c.id === st.child; })[0];
    var parts = Object.keys(GAME_NAMES).map(function (g) { return GAME_NAMES[g].replace(' 찾기', '') + ' ' + (clears[g] || 0) + '번'; });
    return '<div class="fd-record">🏅 ' + childMeta.name + ' 탐정 기록: 모두 ' + total + '번 성공, ⭐ ' + (s.stars || 0) + '개 (' + parts.join(' · ') + ') · 이 기기에 저장돼요</div>';
  };

  // ---- 상호작용 연결 --------------------------------------------------------
  EduApp.prototype.fdBind = function () {
    var st = this.fdState(), self = this;
    if (st.game === 'word') this.fdBindWord();
    if (st.game === 'hidden') {
      var svg = document.getElementById('fdScene');
      if (svg) svg.addEventListener('click', function (e) { self.fdTapHidden(e, svg); });
    }
    if (st.game === 'diff') {
      document.querySelectorAll('#fdBody .fd-scene').forEach(function (svg) {
        svg.addEventListener('click', function (e) { self.fdTapDiff(e, svg); });
      });
    }
  };

  function svgPoint(svg, e) {
    var pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    var m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    var p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }

  EduApp.prototype.fdSound = function (kind) {
    try {
      if (kind === 'ok' && this.playPop) this.playPop();
      else if (kind === 'ok2' && this.playSuccess) this.playSuccess();
      else if (kind === 'miss' && this.playBeep) this.playBeep(180, 'square', 0.09, 0.05);
    } catch (e) {}
  };

  EduApp.prototype.fdUpdateCount = function () {
    var pr = this.fdProgress();
    var el = document.getElementById('fdCount');
    if (el) el.textContent = '찾음 ' + pr[0] + ' / ' + pr[1];
    if (pr[1] > 0 && pr[0] >= pr[1]) this.fdComplete();
  };

  // --- 숨은 낱말: 끌기 또는 두 번 누르기
  EduApp.prototype.fdBindWord = function () {
    var grid = document.getElementById('fdGrid');
    if (!grid) return;
    var self = this, st = this.fdState();
    var dragging = false, startCell = null, lastCell = null, moved = false;

    function cellAt(x, y) {
      var el = document.elementFromPoint(x, y);
      if (!el || !el.classList || !el.classList.contains('fd-cell')) return null;
      return [parseInt(el.getAttribute('data-r'), 10), parseInt(el.getAttribute('data-c'), 10)];
    }
    function line(a, b) {
      var dr = b[0] - a[0], dc = b[1] - a[1];
      var len = Math.max(Math.abs(dr), Math.abs(dc));
      if (len === 0) return [a];
      if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) return null;
      var sr = dr / len, sc = dc / len, cells = [];
      for (var i = 0; i <= len; i++) cells.push([a[0] + sr * i, a[1] + sc * i]);
      return cells;
    }
    function paint(cells) {
      grid.querySelectorAll('.fd-cell.sel').forEach(function (el) { el.classList.remove('sel'); });
      (cells || []).forEach(function (c) {
        var el = grid.querySelector('.fd-cell[data-r="' + c[0] + '"][data-c="' + c[1] + '"]');
        if (el) el.classList.add('sel');
      });
    }
    function clearStart() { grid.querySelectorAll('.fd-cell.start').forEach(function (el) { el.classList.remove('start'); }); }

    grid.addEventListener('pointerdown', function (e) {
      if (st.done) return;
      var c = cellAt(e.clientX, e.clientY);
      if (!c) return;
      e.preventDefault();
      dragging = true; moved = false; lastCell = c;
      if (st.wordSel) { startCell = st.wordSel; } else { startCell = c; }
      paint(line(startCell, c) || [startCell]);
    });
    grid.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var c = cellAt(e.clientX, e.clientY);
      if (!c || (lastCell && c[0] === lastCell[0] && c[1] === lastCell[1])) return;
      moved = true; lastCell = c;
      paint(line(startCell, c) || [startCell]);
    });
    var finish = function (e) {
      if (!dragging) return;
      dragging = false;
      var end = lastCell;
      if (!moved && !st.wordSel) {
        // 첫 번째 누름: 시작 글자로 기억
        st.wordSel = startCell;
        paint([]); clearStart();
        var el = grid.querySelector('.fd-cell[data-r="' + startCell[0] + '"][data-c="' + startCell[1] + '"]');
        if (el) el.classList.add('start');
        return;
      }
      var from = st.wordSel || startCell;
      st.wordSel = null; clearStart();
      if (from[0] === end[0] && from[1] === end[1]) { paint([]); return; }
      var cells = line(from, end);
      paint([]);
      self.fdCheckWord(cells);
    };
    grid.addEventListener('pointerup', finish);
    grid.addEventListener('pointercancel', function () { dragging = false; paint([]); });
    grid.addEventListener('pointerleave', function (e) { if (dragging && e.pointerType === 'mouse') finish(e); });
  };

  EduApp.prototype.fdCheckWord = function (cells) {
    var st = this.fdState(), p = st.puzzle;
    var hit = null;
    if (cells) {
      var key = cells.map(function (c) { return c[0] + '_' + c[1]; }).join('|');
      var rev = cells.slice().reverse().map(function (c) { return c[0] + '_' + c[1]; }).join('|');
      p.words.forEach(function (w) {
        if (w.found || hit) return;
        var wk = w.cells.map(function (c) { return c[0] + '_' + c[1]; }).join('|');
        if (wk === key || wk === rev) hit = w;
      });
    }
    var grid = document.getElementById('fdGrid');
    if (!hit) {
      st.misses++;
      this.fdSound('miss');
      (cells || []).forEach(function (c) {
        var el = grid && grid.querySelector('.fd-cell[data-r="' + c[0] + '"][data-c="' + c[1] + '"]');
        if (el) { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); }
      });
      return;
    }
    hit.found = true;
    this.fdSound('ok2');
    hit.cells.forEach(function (c) {
      var el = grid.querySelector('.fd-cell[data-r="' + c[0] + '"][data-c="' + c[1] + '"]');
      if (el) { el.classList.add('found'); el.style.background = hit.color; }
    });
    var idx = p.words.indexOf(hit);
    var wEl = document.getElementById('fdWord' + idx);
    if (wEl) wEl.classList.add('done');
    if (this.speak) { try { this.speak(hit.word, 'ko-KR'); } catch (e) {} }
    this.fdUpdateCount();
  };

  // --- 숨은 그림
  EduApp.prototype.fdTapHidden = function (e, svg) {
    var st = this.fdState(), p = st.puzzle;
    if (st.done) return;
    var pt = svgPoint(svg, e);
    var best = null, bestD = 1e9;
    p.targets.forEach(function (t) {
      if (t.found) return;
      var d = dist(t, pt);
      if (d < Math.max(t.size * 0.75, 16) && d < bestD) { best = t; bestD = d; }
    });
    if (best) {
      best.found = true;
      this.fdSound('ok2');
      if (this.speak) { try { this.speak(best.name, 'ko-KR'); } catch (er) {} }
    } else {
      st.misses++;
      p.misses.push(pt);
      if (p.misses.length > 6) p.misses.shift();
      this.fdSound('miss');
    }
    var body = document.getElementById('fdBody');
    if (body) body.innerHTML = hiddenBodyHtml(p);
    this.fdBind();
    this.fdUpdateCount();
  };

  // --- 다른 그림
  EduApp.prototype.fdTapDiff = function (e, svg) {
    var st = this.fdState(), p = st.puzzle;
    if (st.done) return;
    var side = svg.getAttribute('data-side');
    var pt = svgPoint(svg, e);
    var hit = null;
    p.diffs.forEach(function (d) {
      if (d.found || hit) return;
      var r = Math.max(d.r, 18) * 1.15;
      if (dist(d, pt) < r || (d.type === 'move' && dist({ x: d.x2, y: d.y2 }, pt) < r)) hit = d;
    });
    if (hit) { hit.found = true; this.fdSound('ok2'); }
    else {
      st.misses++;
      p.misses.push({ x: pt.x, y: pt.y, side: side });
      if (p.misses.length > 6) p.misses.shift();
      this.fdSound('miss');
    }
    var body = document.getElementById('fdBody');
    if (body) body.innerHTML = diffBodyHtml(p);
    this.fdBind();
    this.fdUpdateCount();
  };

  // --- 숫자 순서
  EduApp.prototype.fdTapNumber = function (i, btn) {
    var st = this.fdState(), p = st.puzzle;
    if (st.done) return;
    var c = p.cells[i];
    if (c.v === p.next) {
      p.next++;
      btn.classList.add('done');
      this.fdSound('ok');
      var nx = document.getElementById('fdNext');
      if (nx) nx.innerHTML = p.next <= p.n * p.n ? '찾을 숫자: <b>' + p.next + '</b>' : '다 찾았어요!';
      this.fdUpdateCount();
    } else if (c.v > p.next) {
      st.misses++;
      this.fdSound('miss');
      btn.classList.remove('bad'); void btn.offsetWidth; btn.classList.add('bad');
    }
  };

  // ---- 힌트 -----------------------------------------------------------------
  EduApp.prototype.fdHint = function () {
    var st = this.fdState(), p = st.puzzle;
    if (!p || st.done) return;
    st.hints++;
    if (st.game === 'word') {
      var w = p.words.filter(function (x) { return !x.found; })[0];
      if (!w) return;
      var el = document.querySelector('#fdGrid .fd-cell[data-r="' + w.cells[0][0] + '"][data-c="' + w.cells[0][1] + '"]');
      if (el) { el.classList.remove('hint'); void el.offsetWidth; el.classList.add('hint'); }
      if (this.showToast) this.showToast('💡 ' + w.emoji + ' ' + w.word + '의 첫 글자가 반짝여요!');
    } else if (st.game === 'hidden') {
      var t = p.targets.filter(function (x) { return !x.found; })[0];
      if (!t) return;
      var g = document.getElementById('fdMarks');
      if (g) {
        var r = 70;
        var cx = Math.min(Math.max(t.x + (Math.random() * 40 - 20), r), W - r), cy = Math.min(Math.max(t.y + (Math.random() * 40 - 20), r), H - r);
        g.insertAdjacentHTML('beforeend', '<circle class="fd-ring hintring" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r + '"/>');
      }
      if (this.showToast) this.showToast('💡 ' + t.emoji + ' ' + t.name + '은(는) 노란 동그라미 안에 있어요!');
    } else if (st.game === 'diff') {
      var d = p.diffs.filter(function (x) { return !x.found; })[0];
      if (!d) return;
      document.querySelectorAll('#fdBody .fd-marks').forEach(function (gm) {
        gm.insertAdjacentHTML('beforeend', '<circle class="fd-ring hintring" cx="' + d.x.toFixed(1) + '" cy="' + d.y.toFixed(1) + '" r="' + Math.max(d.r * 2.2, 45).toFixed(1) + '"/>');
      });
      if (this.showToast) this.showToast('💡 노란 동그라미 근처를 잘 보세요!');
    } else {
      var idx = -1;
      p.cells.forEach(function (c, i) { if (c.v === p.next) idx = i; });
      var b = document.querySelector('.fd-num[data-i="' + idx + '"]');
      if (b) { b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint'); }
    }
  };

  // ---- 완료 -----------------------------------------------------------------
  EduApp.prototype.fdComplete = function () {
    var st = this.fdState();
    if (st.done) return;
    st.done = true;
    st.elapsed = Math.floor((Date.now() - st.startedAt) / 1000);
    this.fdStopTimer();
    var timerEl = document.getElementById('fdTimer');
    if (timerEl) timerEl.textContent = '⏱️ ' + fmtTime(st.elapsed);
    var box = document.getElementById('fdDoneBox');
    if (box) box.innerHTML = this.fdDoneHtml();
    var hintBtn = document.querySelector('.fd-btn.hint');
    if (hintBtn) hintBtn.disabled = true;

    var stats = loadStats();
    var s = stats[st.child] || { clears: {}, best: {}, stars: 0 };
    s.clears = s.clears || {}; s.best = s.best || {};
    s.clears[st.game] = (s.clears[st.game] || 0) + 1;
    s.stars = (s.stars || 0) + (st.lastStars || 1);
    var bk = st.game + '_' + st.level;
    var newBest = s.best[bk] === undefined || st.elapsed < s.best[bk];
    if (newBest) s.best[bk] = st.elapsed;
    stats[st.child] = s;
    saveStats(stats);

    var rec = document.querySelector('#findRoot .fd-record');
    var recHtml = this.fdRecordHtml();
    if (rec) rec.outerHTML = recHtml;
    else { var rootEl = document.getElementById('findRoot'); if (rootEl) rootEl.insertAdjacentHTML('beforeend', recHtml); }
    if (this.playFanfare) { try { this.playFanfare(); } catch (e) {} }
    var childMeta = CHILDREN.filter(function (c) { return c.id === st.child; })[0];
    var levelLabel = LEVELS.filter(function (l) { return l.id === st.level; })[0].label;
    if (this.showToast) this.showToast('🎉 ' + childMeta.name + ' 탐정 성공!' + (newBest ? ' 🏆 새 최고 기록!' : ''), 2800);
    this.fdLog(st.child, '🔍', '찾아라 탐정단 · ' + GAME_NAMES[st.game], levelLabel + ' · ' + fmtTime(st.elapsed) + ' · ⭐' + (st.lastStars || 1), Math.max(st.elapsed, 1));
    if (box && box.scrollIntoView) { try { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {} }
  };

  EduApp.prototype.fdLog = function (childId, icon, title, detail, sec) {
    var payload = {
      childId: childId,
      childName: childId === 'eunchan' ? '정은찬' : '정은우',
      type: 'find', icon: icon, title: title, detail: detail, category: 'find',
      timeSpentSec: sec,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19)
    };
    var self = this;
    var saveLocal = function () {
      try {
        var db = self.getLocalFamilyDb();
        db.activities = db.activities || [];
        payload.id = 'act_' + Date.now();
        db.activities.unshift(payload);
        if (db.activities.length > 200) db.activities = db.activities.slice(0, 200);
        self.saveLocalFamilyDb(db);
      } catch (e) {}
    };
    try {
      var headers = this.getAuthHeaders ? this.getAuthHeaders({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' };
      fetch('/api/activity', { method: 'POST', headers: headers, body: JSON.stringify(payload) })
        .then(function (r) { if (!r.ok) saveLocal(); })
        .catch(saveLocal);
    } catch (e) { saveLocal(); }
  };

  // ---- 선택 바꾸기 ----------------------------------------------------------
  EduApp.prototype.fdSetGame = function (g) {
    var st = this.fdState();
    if (st.game === g) return;
    st.game = g; st.puzzle = null;
    this.renderFind();
  };
  EduApp.prototype.fdSelectChild = function (id) {
    var st = this.fdState();
    st.child = id;
    st.level = CHILDREN.filter(function (c) { return c.id === id; })[0].level;
    st.puzzle = null;
    this.renderFind();
  };
  EduApp.prototype.fdSelectLevel = function (lv) {
    var st = this.fdState();
    st.level = lv; st.puzzle = null;
    this.renderFind();
  };
  EduApp.prototype.fdSelectTheme = function (key, val) {
    var st = this.fdState();
    st[key] = val; st.puzzle = null;
    this.renderFind();
  };
  EduApp.prototype.fdRestart = function () {
    this.fdState().puzzle = null;
    this.renderFind();
  };

  // ---- 숨은 낱말 인쇄 -------------------------------------------------------
  EduApp.prototype.fdPrintWord = function () {
    var st = this.fdState(), p = st.puzzle;
    if (!p || st.game !== 'word') return;
    var sheet = document.getElementById('fdPrintSheet');
    if (!sheet) { sheet = document.createElement('div'); sheet.id = 'fdPrintSheet'; document.body.appendChild(sheet); }
    var h = '<h2>🔍 숨은 낱말 찾기</h2><div>이름: ____________ &nbsp; 날짜: ____________</div><table>';
    for (var r = 0; r < p.size; r++) {
      h += '<tr>';
      for (var c = 0; c < p.size; c++) h += '<td>' + esc(p.grid[r][c]) + '</td>';
      h += '</tr>';
    }
    h += '</table><div class="fd-print-words">찾을 낱말: ' + p.words.map(function (w) { return '□ ' + w.emoji + ' ' + esc(w.word); }).join(' &nbsp; ') + '</div>';
    sheet.innerHTML = h;
    document.body.classList.add('fd-printing');
    var done = function () { document.body.classList.remove('fd-printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    try { window.print(); } catch (e) {}
    setTimeout(done, 1500);
  };

  // ---- 탭 전환에 연결 -------------------------------------------------------
  var origSwitch = EduApp.prototype.switchTab;
  EduApp.prototype.switchTab = function (tabId) {
    origSwitch.call(this, tabId);
    if (tabId === 'find') {
      try { this.renderFind(); } catch (e) { console.error('Find render error:', e); }
    } else {
      this.fdStopTimer();
    }
  };

  // 테스트용 생성기 노출
  window.FIND_GAMES = { makeWordPuzzle: makeWordPuzzle, makeHiddenPuzzle: makeHiddenPuzzle, makeDiffPuzzle: makeDiffPuzzle, makeNumberPuzzle: makeNumberPuzzle, WORD_THEMES: WORD_THEMES };
})();
