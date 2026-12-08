// ============================================================================
// 🎯 수소비 아이 미션: 주차마다 과목별로 아이가 화면에서 직접 푸는 문제
// - 수학·연산·한자·칠교·두뇌 톡톡·언어 톡톡: 주차 주제에 맞춰 문제를 그때그때 만들어요.
// - 한글·국어·어휘·논술: 주차마다 직접 쓴 문제를 섞어서 내요.
// - window.SUSO_QUIZ.build(stageId, weekIndex, subjectKey, week) → 문제 배열
// - 문제: { q, say, passage, visual(html), memo[], opts[], ans }
// ============================================================================
(function () {
  if (typeof window === 'undefined') return;

  // ---- 도우미 -------------------------------------------------------------
  function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function uniq(a) { var o = []; a.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }
  function mk(q, ans, wrongs, extra) {
    var opts = shuffle(uniq([String(ans)].concat(wrongs.map(String)).filter(function (x, i, arr) { return i === 0 || x !== String(ans); })));
    var o = { q: q, opts: opts, ans: opts.indexOf(String(ans)) };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  function numWrongs(ans, lo, hi, n) {
    n = n || 2;
    var out = [], tries = 0;
    while (out.length < n && tries < 200) {
      tries++;
      var d = rnd(1, 3) * (Math.random() < 0.5 ? -1 : 1);
      var v = ans + d;
      if (tries > 60) v = rnd(lo, hi);
      if (v < lo || v > hi || v === ans || out.indexOf(v) >= 0) continue;
      out.push(v);
    }
    return out;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  var OBJ = ['🍎', '🍓', '🐟', '⭐', '🚗', '🎈', '🐥', '🍪', '🌸', '⚽', '🍩', '🐞'];
  var ANIMALS = ['🐶', '🐱', '🐰', '🐻', '🐼', '🦊', '🐯', '🐸', '🐵', '🐷'];
  function emojiGroup(e, n, cls) {
    var h = '<div class="sq-group' + (cls ? ' ' + cls : '') + '">';
    for (var i = 0; i < n; i++) {
      if (i && i % 5 === 0) h += '<i class="sq-gap"></i>';
      h += '<span>' + e + '</span>';
    }
    return h + '</div>';
  }
  function bigText(t) { return '<div class="sq-big">' + esc(t) + '</div>'; }
  function two(a, b) {
    return '<div class="sq-two"><div><b>가</b>' + a + '</div><div><b>나</b>' + b + '</div></div>';
  }

  // ---- SVG 그림 ------------------------------------------------------------
  function clockSvg(h, m) {
    var s = '<svg class="sq-clock" viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="#fff" stroke="#334155" stroke-width="4"/>';
    for (var i = 1; i <= 12; i++) {
      var a = (i * 30 - 90) * Math.PI / 180;
      s += '<text x="' + (60 + Math.cos(a) * 44).toFixed(1) + '" y="' + (60 + Math.sin(a) * 44 + 5).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#334155">' + i + '</text>';
    }
    var ha = ((h % 12) * 30 + m * 0.5 - 90) * Math.PI / 180;
    var ma = (m * 6 - 90) * Math.PI / 180;
    s += '<line x1="60" y1="60" x2="' + (60 + Math.cos(ha) * 26).toFixed(1) + '" y2="' + (60 + Math.sin(ha) * 26).toFixed(1) + '" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>';
    s += '<line x1="60" y1="60" x2="' + (60 + Math.cos(ma) * 40).toFixed(1) + '" y2="' + (60 + Math.sin(ma) * 40).toFixed(1) + '" stroke="#2563eb" stroke-width="4" stroke-linecap="round"/>';
    return s + '<circle cx="60" cy="60" r="4" fill="#334155"/></svg>';
  }
  function barsSvg(la, lb) {
    var s = '<svg class="sq-bars" viewBox="0 0 260 90">';
    s += '<text x="6" y="30" font-size="16" font-weight="800" fill="#334155">가</text><rect x="30" y="14" width="' + la + '" height="22" rx="8" fill="#60a5fa"/>';
    s += '<text x="6" y="74" font-size="16" font-weight="800" fill="#334155">나</text><rect x="30" y="58" width="' + lb + '" height="22" rx="8" fill="#f59e0b"/>';
    return s + '</svg>';
  }
  function cupsSvg(ha, hb) {
    function cup(x, h, label) {
      return '<text x="' + (x + 30) + '" y="16" text-anchor="middle" font-size="15" font-weight="800" fill="#334155">' + label + '</text>' +
        '<rect x="' + x + '" y="' + (100 - h) + '" width="60" height="' + h + '" fill="#7dd3fc"/>' +
        '<path d="M' + x + ' 24 L' + x + ' 100 L' + (x + 60) + ' 100 L' + (x + 60) + ' 24" fill="none" stroke="#334155" stroke-width="3"/>';
    }
    return '<svg class="sq-bars" viewBox="0 0 200 106">' + cup(25, ha, '가') + cup(115, hb, '나') + '</svg>';
  }
  var SHAPES = {
    tri: '<polygon points="50,8 92,88 8,88" fill="#f472b6"/>',
    sq: '<rect x="14" y="14" width="72" height="72" fill="#60a5fa"/>',
    circle: '<circle cx="50" cy="50" r="40" fill="#facc15"/>',
    rect: '<rect x="6" y="28" width="88" height="44" fill="#34d399"/>',
    para: '<polygon points="30,24 94,24 70,76 6,76" fill="#a78bfa"/>',
    bigtri: '<polygon points="6,90 94,90 50,10" fill="#fb923c"/>'
  };
  function shapeSvg(k, rot) {
    return '<svg class="sq-shape" viewBox="0 0 100 100"><g transform="rotate(' + (rot || 0) + ' 50 50)">' + SHAPES[k] + '</g></svg>';
  }

  // ---- 수학 문제 만들기 ------------------------------------------------------
  var M = {};
  M.count = function (p) {
    var n = rnd(p.min || 1, p.max || 5), e = pick(OBJ);
    return mk('몇 개일까요? 하나씩 세어 봐요.', n, numWrongs(n, 1, Math.max(p.max + 2, 6)), { visual: emojiGroup(e, n) });
  };
  M.countPick = function (p) {
    var n = rnd(p.min || 1, p.max || 10), e = pick(OBJ);
    var w = numWrongs(n, 1, p.max || 10);
    var q = mk('숫자 ' + n + '만큼 있는 것은?', n, w, { visual: bigText(n) });
    q.opts = q.opts.map(function (v) { return emojiGroup(e, +v, 'sm'); });
    return q;
  };
  M.more = function (p) {
    var a = rnd(1, p.max || 8), b;
    do { b = rnd(1, p.max || 8); } while (Math.abs(a - b) < 2);
    var e1 = pick(OBJ), e2 = pick(OBJ);
    var askMore = Math.random() < 0.6;
    var ans = (askMore ? a > b : a < b) ? '가' : '나';
    return mk(askMore ? '더 많은 쪽은 어디일까요?' : '더 적은 쪽은 어디일까요?', ans, [ans === '가' ? '나' : '가'], { visual: two(emojiGroup(e1, a, 'sm'), emojiGroup(e2, b, 'sm')) });
  };
  M.long = function () {
    var a = rnd(60, 220), b;
    do { b = rnd(60, 220); } while (Math.abs(a - b) < 40);
    var askLong = Math.random() < 0.6;
    var ans = (askLong ? a > b : a < b) ? '가' : '나';
    return mk(askLong ? '더 긴 것은 어느 것일까요?' : '더 짧은 것은 어느 것일까요?', ans, [ans === '가' ? '나' : '가'], { visual: barsSvg(a, b) });
  };
  M.shapeName = function (p) {
    var list = [['tri', '세모 (삼각형)'], ['sq', '네모 (사각형)'], ['circle', '동그라미 (원)']];
    var it = pick(list);
    if (p && p.sides && it[0] !== 'circle' && Math.random() < 0.5) {
      var n = it[0] === 'tri' ? 3 : 4;
      return mk('이 모양은 곧은 선(변)이 몇 개일까요?', n, n === 3 ? [4, 5] : [3, 5], { visual: shapeSvg(it[0], rnd(0, 3) * 15) });
    }
    return mk('이 모양의 이름은?', it[1], list.filter(function (x) { return x !== it; }).map(function (x) { return x[1]; }), { visual: shapeSvg(it[0], rnd(0, 2) * 20) });
  };
  M.ordinal = function () {
    var row = shuffle(ANIMALS).slice(0, 5);
    var names = ['첫째', '둘째', '셋째', '넷째', '다섯째'];
    var i = rnd(0, 4);
    return mk('왼쪽부터 ' + names[i] + '는 누구일까요?', row[i], row.filter(function (_, j) { return j !== i; }).slice(0, 2), { visual: '<div class="sq-row">' + row.map(function (a) { return '<span>' + a + '</span>'; }).join('') + '</div><div class="sq-arrow">👉 왼쪽부터</div>' });
  };
  M.oneMore = function (p) {
    var max = p.max || 10;
    var n = rnd(1, max - 1), more = Math.random() < 0.5;
    var ans = more ? n + 1 : n - 1;
    if (ans < 0) { more = true; ans = n + 1; }
    return mk(n + '보다 하나 더 ' + (more ? '큰' : '작은') + ' 수는?', ans, numWrongs(ans, 0, max + 1), { visual: bigText(n) });
  };
  M.next = function (p) {
    var max = p.max || 100, step = p.step || 1;
    var n = rnd(p.min || 1, max - step);
    var back = p.back && Math.random() < 0.4;
    var ans = back ? n - step : n + step;
    if (ans < 0) { back = false; ans = n + step; }
    var q = step === 1 ? (n + (back ? '보다 1 작은 수는?' : ' 다음 수는?')) : (n + '에서 ' + step + '씩 ' + (back ? '거꾸로 ' : '') + '뛰어 세면 다음 수는?');
    return mk(q, ans, numWrongs(ans, 0, max + step).concat([back ? n + step : n - step]).filter(function (x) { return x !== ans && x >= 0; }).slice(0, 2), { visual: bigText(n) });
  };
  M.pattern = function (p) {
    var set = shuffle(OBJ).slice(0, 3);
    var kinds = p && p.hard ? ['ABC', 'AAB', 'ABB', 'AB'] : ['AB', 'AB', 'AAB'];
    var k = pick(kinds);
    var unit = k.split('').map(function (c) { return set[c.charCodeAt(0) - 65]; });
    var seq = [];
    for (var i = 0; i < unit.length * 2 + 1; i++) seq.push(unit[i % unit.length]);
    var ans = unit[seq.length % unit.length];
    return mk('규칙을 찾아요. 다음에 올 것은?', ans, set.filter(function (x) { return x !== ans; }), { visual: '<div class="sq-row">' + seq.map(function (e) { return '<span>' + e + '</span>'; }).join('') + '<span class="sq-mark">?</span></div>' });
  };
  M.gather = function (p) {
    var max = p.max || 10, a = rnd(1, max - 1), b = rnd(1, max - a), e = pick(OBJ);
    return mk(a + '와(과) ' + b + '를(을) 모으면 몇일까요?', a + b, numWrongs(a + b, 1, max + 2), { visual: '<div class="sq-two plus"><div>' + emojiGroup(e, a, 'sm') + '</div><div>' + emojiGroup(e, b, 'sm') + '</div></div>' });
  };
  M.split = function (p) {
    var max = p.max || 10, c = rnd(3, max), a = rnd(1, c - 1);
    return mk(c + '는(은) ' + a + '와(과) 몇으로 가를 수 있을까요?', c - a, numWrongs(c - a, 1, max), { visual: '<div class="sq-split"><b>' + c + '</b><div><span>' + a + '</span><span class="sq-mark">?</span></div></div>' });
  };
  M.make10 = function () {
    var a = rnd(1, 9);
    return Math.random() < 0.5
      ? mk(a + '와(과) 몇을 모으면 10이 될까요?', 10 - a, numWrongs(10 - a, 1, 9), { visual: emojiGroup('🔵', a, 'sm') })
      : mk(a + ' + □ = 10, □에 알맞은 수는?', 10 - a, numWrongs(10 - a, 1, 9), { visual: bigText(a + ' + □ = 10') });
  };
  M.add = function (p) {
    var max = p.max || 10, a = rnd(1, max - 1), b = rnd(1, max - a);
    return mk(a + ' + ' + b + ' = ?', a + b, numWrongs(a + b, 1, max + 3), { visual: bigText(a + ' + ' + b + ' = ?'), say: a + ' 더하기 ' + b + '는 얼마일까요?' });
  };
  M.sub = function (p) {
    var max = p.max || 10, a = rnd(2, max), b = rnd(1, a - 1);
    return mk(a + ' − ' + b + ' = ?', a - b, numWrongs(a - b, 0, max), { visual: bigText(a + ' − ' + b + ' = ?'), say: a + ' 빼기 ' + b + '는 얼마일까요?' });
  };
  M.mix = function (p) { return Math.random() < 0.5 ? M.add(p) : M.sub(p); };
  M.add20n = function () { // 10 넘지 않는 받아올림 없는 20까지
    if (Math.random() < 0.5) { var a = rnd(11, 17), b = rnd(1, 19 - a); return mk(a + ' + ' + b + ' = ?', a + b, numWrongs(a + b, 10, 20), { visual: bigText(a + ' + ' + b + ' = ?'), say: a + ' 더하기 ' + b }); }
    var c = rnd(13, 19), d = rnd(1, c - 10); return mk(c + ' − ' + d + ' = ?', c - d, numWrongs(c - d, 10, 19), { visual: bigText(c + ' − ' + d + ' = ?'), say: c + ' 빼기 ' + d });
  };
  M.add20c = function () {
    var a = rnd(2, 9), b = rnd(11 - a, 9);
    return mk(a + ' + ' + b + ' = ?', a + b, numWrongs(a + b, 10, 18), { visual: bigText(a + ' + ' + b + ' = ?'), say: a + ' 더하기 ' + b + '는?' });
  };
  M.sub20b = function () {
    var b = rnd(2, 9), a = 10 + rnd(0, b - 1);
    return mk(a + ' − ' + b + ' = ?', a - b, numWrongs(a - b, 1, 9), { visual: bigText(a + ' − ' + b + ' = ?'), say: a + ' 빼기 ' + b + '는?' });
  };
  M.mix20 = function () { return Math.random() < 0.5 ? M.add20c() : M.sub20b(); };
  M.sub10from = function () { var a = rnd(1, 9); return mk('10 − ' + a + ' = ?', 10 - a, numWrongs(10 - a, 0, 9), { visual: emojiGroup('🍬', 10, 'sm') + bigText('10 − ' + a), say: '10 빼기 ' + a + '는?' }); };
  M.tens = function () {
    if (Math.random() < 0.5) { var a = rnd(1, 8), b = rnd(1, 9 - a); return mk((a * 10) + ' + ' + (b * 10) + ' = ?', (a + b) * 10, [(a + b) * 10 + 10, (a + b) * 10 - 10, a + b].filter(function (x) { return x > 0; }), { visual: bigText((a * 10) + ' + ' + (b * 10)) }); }
    var c = rnd(2, 9), d = rnd(1, c - 1); return mk((c * 10) + ' − ' + (d * 10) + ' = ?', (c - d) * 10, [(c - d) * 10 + 10, Math.max(10, (c - d) * 10 - 10), c - d], { visual: bigText((c * 10) + ' − ' + (d * 10)) });
  };
  M.cmp2 = function (p) {
    var max = p.max || 99, a = rnd(10, max), b;
    do { b = rnd(10, max); } while (b === a);
    return mk(a + ' ○ ' + b + ', ○에 알맞은 것은?', a > b ? '>' : '<', [a > b ? '<' : '>', '='], { visual: bigText(a + ' ○ ' + b), say: a + '와 ' + b + ' 중 어느 쪽이 클까요? 알맞은 기호를 골라요.' });
  };
  M.add2 = function () {
    var a = rnd(1, 8) * 10 + rnd(0, 8), b = rnd(1, 9 - Math.floor(a / 10)) * 10 + rnd(0, 9 - (a % 10));
    return mk(a + ' + ' + b + ' = ?', a + b, [a + b + 10, a + b - 10, a + b + 1].filter(function (x) { return x > 0; }), { visual: bigText(a + ' + ' + b + ' = ?'), say: a + ' 더하기 ' + b });
  };
  M.sub2 = function () {
    var a = rnd(2, 9) * 10 + rnd(1, 9), b = rnd(1, Math.floor(a / 10) - 1) * 10 + rnd(0, a % 10);
    return mk(a + ' − ' + b + ' = ?', a - b, [a - b + 10, Math.abs(a - b - 10) || 1, a - b + 1], { visual: bigText(a + ' − ' + b + ' = ?'), say: a + ' 빼기 ' + b });
  };
  M.clock = function (p) {
    var h = rnd(1, 12), m = p && p.half ? pick([0, 30]) : 0;
    var label = function (hh, mm) { return hh + '시' + (mm ? ' 30분' : ''); };
    var w = [label(h % 12 + 1, m), label(h === 1 ? 12 : h - 1, m)];
    if (p && p.half) w.push(label(h, m ? 0 : 30));
    return mk('시계가 가리키는 시각은?', label(h, m), w, { visual: clockSvg(h, m) });
  };
  M.bundles = function (p) {
    var t = rnd(p.minT || 1, p.maxT || 4), o = rnd(0, 9);
    var v = '<div class="sq-bundles">';
    for (var i = 0; i < t; i++) v += '<span class="sq-ten">10</span>';
    for (var j = 0; j < o; j++) v += '<span class="sq-one"></span>';
    v += '</div>';
    var n = t * 10 + o;
    return mk('10개씩 묶음 ' + t + '개와 낱개 ' + o + '개는 모두 몇일까요?', n, [o * 10 + t, n + 10, n - 1].filter(function (x) { return x > 0 && x !== n; }).slice(0, 2), { visual: v });
  };
  var NATIVE = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
  var SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  M.numWord = function () {
    var n = rnd(1, 9), r = Math.random();
    if (r < 0.4) return mk('“' + NATIVE[n] + '”는 숫자로?', n, numWrongs(n, 1, 9), { visual: bigText(NATIVE[n]) });
    if (r < 0.7) return mk('“' + SINO[n] + '”는 숫자로?', n, numWrongs(n, 1, 9), { visual: bigText(SINO[n]) });
    return mk('사과 ' + n + '개를 셀 때 바르게 읽은 것은?', '사과 ' + NATIVE[n] + ' 개', ['사과 ' + SINO[n] + ' 개', '사과 ' + NATIVE[n % 9 + 1] + ' 개'], { visual: emojiGroup('🍎', n, 'sm') });
  };
  M.clips = function () {
    var n = rnd(2, 7);
    var v = '<div class="sq-measure"><div class="sq-pencil" style="width:' + (n * 34) + 'px">✏️</div><div class="sq-clips">' + new Array(n + 1).join('<span>📎</span>') + '</div></div>';
    return mk('연필의 길이는 클립 몇 개만큼일까요?', n, numWrongs(n, 1, 9), { visual: v });
  };
  M.volume = function () {
    var a = rnd(25, 70), b;
    do { b = rnd(25, 70); } while (Math.abs(a - b) < 15);
    var more = Math.random() < 0.6, ans = (more ? a > b : a < b) ? '가' : '나';
    return mk('똑같은 컵이에요. 물이 더 ' + (more ? '많이' : '적게') + ' 든 컵은?', ans, [ans === '가' ? '나' : '가'], { visual: cupsSvg(a, b) });
  };
  M.graph = function () {
    var items = shuffle(['🍎', '🍌', '🍇', '🍓']).slice(0, 3);
    var counts;
    do { counts = items.map(function () { return rnd(1, 6); }); } while (uniq(counts).length < 3);
    var v = '<div class="sq-graph">' + items.map(function (e, i) { return '<div><b>' + e + '</b>' + new Array(counts[i] + 1).join('<span></span>') + '</div>'; }).join('') + '</div>';
    if (Math.random() < 0.5) {
      var mx = items[counts.indexOf(Math.max.apply(null, counts))];
      return mk('가족이 좋아하는 과일 그래프예요. 가장 많은 과일은?', mx, items.filter(function (x) { return x !== mx; }), { visual: v });
    }
    var i = rnd(0, 2);
    return mk(items[i] + '을(를) 좋아하는 사람은 몇 명일까요?', counts[i], numWrongs(counts[i], 1, 7), { visual: v });
  };
  M.shop = function (p) {
    var goods = [['🍬', '사탕'], ['🍪', '과자'], ['🧃', '주스'], ['🍦', '아이스크림'], ['✏️', '연필'], ['🎈', '풍선']];
    var two = shuffle(goods).slice(0, 2);
    var a, b;
    if (p && p.big) { a = rnd(1, 4) * 10; b = rnd(1, 4) * 10; } else { a = rnd(1, 5); b = rnd(1, 5); }
    var unit = '원';
    return mk(two[0][1] + ' ' + a + unit + ', ' + two[1][1] + ' ' + b + unit + '. 둘 다 사면 모두 얼마일까요?', (a + b) + unit,
      [(a + b + (p && p.big ? 10 : 1)) + unit, Math.abs(a - b || 1) + unit], { visual: '<div class="sq-two"><div>' + two[0][0] + '<b>' + a + unit + '</b></div><div>' + two[1][0] + '<b>' + b + unit + '</b></div></div>' });
  };
  M.position = function () {
    var cells = shuffle(ANIMALS).slice(0, 9);
    var r = rnd(0, 2), c = rnd(0, 2);
    var dirs = [];
    if (c < 2) dirs.push(['오른쪽', r, c + 1]);
    if (c > 0) dirs.push(['왼쪽', r, c - 1]);
    if (r > 0) dirs.push(['위', r - 1, c]);
    if (r < 2) dirs.push(['아래', r + 1, c]);
    var d = pick(dirs), ans = cells[d[1] * 3 + d[2]];
    var v = '<div class="sq-grid3">' + cells.map(function (e) { return '<span>' + e + '</span>'; }).join('') + '</div>';
    return mk(cells[r * 3 + c] + '의 ' + d[0] + '에 있는 동물은?', ans, shuffle(cells.filter(function (x) { return x !== ans && x !== cells[r * 3 + c]; })).slice(0, 2), { visual: v });
  };
  M.solid = function () {
    var qs = [
      ['어느 쪽으로 굴려도 잘 굴러가는 공 모양은?', '⚽', ['📦', '🥫']],
      ['평평한 면만 있어서 잘 쌓을 수 있는 상자 모양은?', '📦', ['⚽', '🥫']],
      ['세우면 쌓을 수 있고 눕히면 굴러가는 둥근 기둥 모양은?', '🥫', ['⚽', '📦']],
      ['주사위 🎲와 같은 모양은?', '📦', ['⚽', '🥫']],
      ['구슬과 같은 모양은?', '⚽', ['📦', '🥫']]
    ];
    var it = pick(qs);
    return mk(it[0], it[1], it[2]);
  };
  M.storyAdd = function (p) {
    var max = p.max || 9, a = rnd(1, max - 1), b = rnd(1, max - a);
    var t = pick([['🦆', '연못에 오리가 ' + a + '마리 있었어요. ' + b + '마리가 더 왔어요. 모두 몇 마리일까요?'], ['🍪', '접시에 과자가 ' + a + '개 있어요. 엄마가 ' + b + '개를 더 주셨어요. 모두 몇 개일까요?'], ['🐦', '나무에 새가 ' + a + '마리 앉아 있어요. ' + b + '마리가 더 날아왔어요. 모두 몇 마리일까요?']]);
    return mk(t[1], a + b, numWrongs(a + b, 1, max + 2), { visual: '<div class="sq-two plus"><div>' + emojiGroup(t[0], a, 'sm') + '</div><div>' + emojiGroup(t[0], b, 'sm') + '</div></div>' });
  };
  M.storySub = function (p) {
    var max = p.max || 9, a = rnd(3, max), b = rnd(1, a - 1);
    if (Math.random() < 0.35) {
      return mk('사과가 ' + a + '개, 귤이 ' + b + '개 있어요. 사과는 귤보다 몇 개 더 많을까요?', a - b, numWrongs(a - b, 0, max), { visual: two(emojiGroup('🍎', a, 'sm'), emojiGroup('🍊', b, 'sm')) });
    }
    var t = pick([['🎈', '풍선이 ' + a + '개 있었어요. ' + b + '개가 날아갔어요. 남은 풍선은 몇 개일까요?'], ['🍩', '도넛이 ' + a + '개 있어요. ' + b + '개를 먹었어요. 남은 도넛은 몇 개일까요?']]);
    return mk(t[1], a - b, numWrongs(a - b, 0, max), { visual: emojiGroup(t[0], a, 'sm') });
  };
  M.missAdd = function (p) {
    var max = p.max || 9, c = rnd(3, max), a = rnd(1, c - 1);
    return mk(a + ' + □ = ' + c + ', □에 알맞은 수는?', c - a, numWrongs(c - a, 1, max), { visual: bigText(a + ' + □ = ' + c) });
  };
  M.family = function () {
    var a = rnd(1, 5), b = rnd(1, 9 - a);
    while (b === a) b = rnd(1, 9 - a);
    var c = a + b;
    return mk(a + ', ' + b + ', ' + c + ' 세 수로 만든 식 중 맞는 것은?', c + ' − ' + a + ' = ' + b, [c + ' − ' + a + ' = ' + (b + 1), a + ' − ' + c + ' = ' + b], { visual: bigText(a + '  ' + b + '  ' + c) });
  };
  M.compareWords = function () {
    var qs = [
      ['더 무거운 동물은?', '🐘 코끼리', ['🐭 생쥐']],
      ['더 긴 것은?', '🚂 기차', ['🚗 자동차']],
      ['물이 더 많이 담기는 것은?', '🛁 욕조', ['🥛 컵']],
      ['더 넓은 곳은?', '🏟️ 운동장', ['📒 공책']],
      ['더 가벼운 것은?', '🪶 깃털', ['🧱 벽돌']],
      ['키가 더 큰 동물은?', '🦒 기린', ['🐰 토끼']]
    ];
    var it = pick(qs);
    return mk(it[0], it[1], it[2]);
  };
  M.balance = function () {
    var k = rnd(2, 3), n = rnd(2, 3);
    return mk('🍎 1개의 무게는 🍊 ' + k + '개와 같아요. 🍎 ' + n + '개는 🍊 몇 개와 같을까요?', k * n, numWrongs(k * n, 2, 12), { visual: '<div class="sq-big">⚖️ 🍎 = ' + new Array(k + 1).join('🍊') + '</div>' });
  };
  M.seqRule = function (p) {
    var step = pick(p.steps || [1, 2, 5, 10]), s = rnd(1, 20);
    var seq = [s, s + step, s + step * 2, s + step * 3];
    var ans = s + step * 4;
    return mk('규칙에 맞게 다음에 올 수는?', ans, [ans + step, ans - 1, ans + 1].filter(function (x) { return x !== ans; }).slice(0, 2), { visual: bigText(seq.join(', ') + ', □') });
  };
  M.cardMax = function () {
    var d = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).sort(function (a, b) { return b - a; });
    var big = Math.random() < 0.6;
    var ans = big ? d[0] * 10 + d[1] : d[2] * 10 + d[1];
    var w = big ? [d[1] * 10 + d[0], d[0] * 10 + d[2]] : [d[1] * 10 + d[2], d[2] * 10 + d[0]];
    return mk('수 카드 ' + d.join(', ') + ' 중 2장으로 만들 수 있는 가장 ' + (big ? '큰' : '작은') + ' 두 자리 수는?', ans, w, { visual: '<div class="sq-cards">' + shuffle(d).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' });
  };
  M.evenOdd = function () {
    var n = rnd(1, 30);
    if (Math.random() < 0.5) return mk(n + '은(는) 짝수일까요, 홀수일까요?', n % 2 ? '홀수' : '짝수', [n % 2 ? '짝수' : '홀수'], { visual: emojiGroup('🧦', Math.min(n, 20), 'sm') + bigText(n) });
    var even = rnd(1, 15) * 2, odds = shuffle([1, 3, 5, 7, 9, 11, 13, 15, 17, 19]).slice(0, 2);
    return mk('짝수는 어느 것일까요?', even, odds);
  };
  M.missTens = function () {
    var t = rnd(1, 4) * 10, total = 50;
    return mk(t + ' + □ = ' + total + ', □에 알맞은 수는?', total - t, [total - t + 10, total - t - 10].filter(function (x) { return x > 0; }), { visual: bigText(t + ' + □ = ' + total) });
  };
  M.shapeCount = function () {
    var kinds = ['tri', 'sq', 'circle'];
    var list = [];
    for (var i = 0; i < 9; i++) list.push(pick(kinds));
    var target = pick(kinds), names = { tri: '세모', sq: '네모', circle: '동그라미' };
    var n = list.filter(function (k) { return k === target; }).length;
    if (!n) { list[0] = target; n = 1; }
    var v = '<div class="sq-shapes">' + list.map(function (k) { return shapeSvg(k, rnd(0, 3) * 20); }).join('') + '</div>';
    return mk(names[target] + '는 모두 몇 개일까요?', n, numWrongs(n, 1, 9), { visual: v });
  };

  // ---- 주차별 수학 문제 구성 [만들기, 조건] -----------------------------------
  function G(name, p) { return [name, p || {}]; }
  var MATH = {
    basic: [
      { math: [G('count', { min: 1, max: 3 })] },
      { math: [G('count', { min: 2, max: 5 }), G('countPick', { min: 1, max: 5 })] },
      { math: [G('count', { min: 6, max: 10 }), G('next', { min: 1, max: 10 })] },
      { math: [G('more', { max: 8 })] },
      { math: [G('long')] },
      { math: [G('shapeName')] },
      { math: [G('ordinal')] },
      { math: [G('countPick', { min: 1, max: 10 }), G('count', { min: 3, max: 10 })] },
      { math: [G('oneMore', { max: 10 })] },
      { math: [G('pattern')] },
      { math: [G('gather', { max: 10 }), G('split', { max: 6 })] },
      { math: [G('count', { min: 1, max: 10 }), G('oneMore', { max: 10 }), G('pattern'), G('more', { max: 8 })] }
    ],
    grow: [
      { math: [G('count', { min: 11, max: 20 }), G('next', { min: 10, max: 20 })] },
      { math: [G('gather', { max: 10 })] },
      { math: [G('split', { max: 10 })] },
      { math: [G('make10')] },
      { math: [G('add', { max: 10 })] },
      { math: [G('sub', { max: 10 })] },
      { math: [G('clock')] },
      { math: [G('bundles', { minT: 2, maxT: 4 })] },
      { math: [G('clips')] },
      { math: [G('shapeName', { sides: true })] },
      { math: [G('add20n')] },
      { math: [G('shop'), G('add', { max: 10 }), G('sub', { max: 10 })] }
    ],
    master: [
      { math: [G('next', { min: 10, max: 100, back: true }), G('next', { min: 10, max: 90, step: 10 })] },
      { math: [G('cmp2')] },
      { math: [G('add2')], cmath: [G('shop'), G('shop', { big: true })] },
      { math: [G('sub2')] },
      { math: [G('seqRule', { steps: [1, 2, 5, 10] })] },
      { math: [G('clock', { half: true })], cmath: [G('position')] },
      { math: [G('volume'), G('compareWords')] },
      { math: [G('graph')] },
      { math: [G('add20c')], cmath: [G('graph')] },
      { math: [G('sub20b')] },
      { math: [G('cmp2'), G('add2'), G('sub2'), G('clock', { half: true }), G('add20c')] },
      { math: [G('add20c'), G('sub20b'), G('seqRule', {}), G('cmp2')], cmath: [G('shop', { big: true }), G('volume'), G('compareWords')] }
    ],
    elem1: [
      { math: [G('numWord')], calc: [G('gather', { max: 9 }), G('split', { max: 9 })], adv: [G('oneMore', { max: 9 })] },
      { math: [G('solid')], calc: [G('add', { max: 9 })], adv: [G('shapeCount')] },
      { math: [G('storyAdd', { max: 9 })], calc: [G('make10')], adv: [G('missAdd', { max: 9 })] },
      { math: [G('storySub', { max: 9 })], calc: [G('sub', { max: 9 })], adv: [G('family')] },
      { math: [G('compareWords'), G('long'), G('volume')], calc: [G('mix', { max: 10 })], adv: [G('balance')] },
      { math: [G('bundles', { minT: 1, maxT: 4 })], calc: [G('cmp2', { max: 50 })], adv: [G('seqRule', { steps: [1, 2, 10] })] },
      { math: [G('add20c')], calc: [G('add20c')], adv: [G('missAdd', { max: 18 })] },
      { math: [G('sub10from')], calc: [G('sub20b')], adv: [G('cardMax')] },
      { math: [G('clock', { half: true })], calc: [G('mix20')], adv: [G('pattern', { hard: true }), G('seqRule', { steps: [2, 5] })] },
      { math: [G('next', { min: 50, max: 100 }), G('bundles', { minT: 5, maxT: 9 })], calc: [G('tens')], adv: [G('evenOdd')] },
      { math: [G('add2')], calc: [G('add2')], adv: [G('missTens')] },
      { math: [G('add20c'), G('clock', { half: true }), G('bundles', { minT: 3, maxT: 9 }), G('storySub', { max: 9 })], calc: [G('sub2')], adv: [G('cardMax'), G('balance'), G('evenOdd')] }
    ]
  };

  // ---- 한글 (베이직·그로우) ---------------------------------------------------
  var L = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  var V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  function syl(c, v) { return String.fromCharCode(0xAC00 + (L.indexOf(c) * 21 + V.indexOf(v)) * 28); }
  var VSOUND = { 'ㅏ': '아', 'ㅓ': '어', 'ㅗ': '오', 'ㅜ': '우', 'ㅡ': '으', 'ㅣ': '이', 'ㅑ': '야', 'ㅕ': '여', 'ㅛ': '요', 'ㅠ': '유' };
  var CNAME = { 'ㄱ': '기역', 'ㄴ': '니은', 'ㄷ': '디귿', 'ㄹ': '리을', 'ㅁ': '미음', 'ㅂ': '비읍', 'ㅅ': '시옷', 'ㅇ': '이응', 'ㅈ': '지읒', 'ㅊ': '치읓', 'ㅋ': '키읔', 'ㅌ': '티읕', 'ㅍ': '피읖', 'ㅎ': '히읗' };
  var BASIC_CONS = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.split('');
  var BASIC_VOW = 'ㅏㅓㅗㅜㅡㅣ'.split('');
  function vowelQ(set, pool) {
    var v = pick(set);
    var w = shuffle(pool.filter(function (x) { return x !== v; })).slice(0, 2);
    return mk('🔊 “' + VSOUND[v] + '” 소리가 나는 모음은?', v, w, { say: VSOUND[v] + ', 소리가 나는 모음을 골라 보세요.', big: true });
  }
  function consQ(set) {
    var c = pick(set);
    var others = shuffle(BASIC_CONS.filter(function (x) { return x !== c; }));
    var r = Math.random();
    if (r < 0.45) {
      return mk(c + '와(과) ㅏ가 만나면 어떤 글자가 될까요?', syl(c, 'ㅏ'), [syl(others[0], 'ㅏ'), syl(others[1], 'ㅏ')], { visual: bigText(c + ' + ㅏ = ?'), say: CNAME[c] + '과 아가 만나면 어떤 글자가 될까요?', big: true });
    }
    if (r < 0.8) {
      var s = syl(c, pick(['ㅏ', 'ㅗ', 'ㅜ', 'ㅣ']));
      return mk('🔊 “' + s + '”의 첫소리 자음은?', c, [others[0], others[1]], { say: s + ', 의 첫소리 자음을 골라요.', big: true });
    }
    return mk('이 자음의 이름은?', CNAME[c], [CNAME[others[0]], CNAME[others[1]]], { visual: bigText(c) });
  }
  // [그림, 바른 글자, 틀린 글자...]
  var WORDS = {
    basic11: [['🦆', '오리', '오라', '우리'], ['🍇', '포도', '포다', '파도'], ['🦁', '사자', '사주', '소자'], ['🧢', '모자', '무자', '모저'], ['🦋', '나비', '나보', '너비'], ['🌳', '나무', '나모', '너무'], ['🥒', '오이', '우이', '오아'], ['🦊', '여우', '야우', '여오'], ['🍅', '토마토', '토마투', '타마토'], ['🚂', '기차', '기초', '거차']],
    grow1: [['⚽', '공', '곤', '곰'], ['🍞', '빵', '빤', '빰'], ['🐯', '호랑이', '호란이', '호람이'], ['🎈', '풍선', '푼선', '품선'], ['🐉', '용', '욘', '욤'], ['🍬', '사탕', '사탄', '사탐']],
    grow2: [['👁️', '눈', '눙', '눔'], ['🐻', '곰', '곤', '공'], ['🖐️', '손', '솜', '송'], ['🐍', '뱀', '밴', '뱅'], ['🦒', '기린', '기림', '기링'], ['💰', '돈', '돔', '동']],
    grow3: [['🌕', '달', '닥', '단'], ['📕', '책', '챌', '챈'], ['🍯', '꿀', '꾹', '꿈'], ['🍉', '수박', '수발', '수반'], ['⭐', '별', '벽', '변'], ['🪨', '돌', '독', '돈']],
    grow4: [['👕', '옷', '옵', '옫'], ['🍚', '밥', '밧', '받'], ['👄', '입', '잇', '읻'], ['🧤', '장갑', '장갓', '장갇'], ['🪮', '빗', '빕', '빋']],
    grow5: [['🐰', '토끼', '토기', '토키'], ['🍓', '딸기', '달기', '탈기'], ['🍞', '빵', '방', '팡'], ['🌸', '꽃', '곷', '콧'], ['🌍', '땅', '당', '탕'], ['🌱', '씨앗', '시앗', '히앗']],
    grow6: [['🚢', '배', '바', '베'], ['🦀', '게', '가', '기'], ['🔑', '열쇠', '열세', '열사'], ['🐭', '쥐', '주', '지'], ['👂', '귀', '구', '기'], ['🐶', '개', '기', '고']],
    grow7: [['🍎', '사과', '사고', '사가'], ['🪑', '의자', '으자', '이자'], ['🧑‍⚕️', '의사', '으사', '이사'], ['🐒', '원숭이', '언숭이', '운숭이'], ['🍉', '과일', '고일', '가일']],
    grow8: [['🐔', '닭', '닥', '달'], ['8️⃣', '여덟', '여덜', '여덥'], ['🪴', '흙', '흑', '흘'], ['🏷️', '값', '갑', '갓']]
  };
  function wordQs(list) {
    return list.map(function (w) { return mk('그림에 맞게 바르게 쓴 낱말은?', w[1], w.slice(2), { visual: '<div class="sq-pic">' + w[0] + '</div>', say: '그림을 보고 바르게 쓴 낱말을 골라요.' }); });
  }
  var HANGUL_GEN = {
    basic: [
      function () { return vowelQ(['ㅏ', 'ㅓ'], ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ']); },
      function () { return vowelQ(['ㅗ', 'ㅜ'], ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ']); },
      function () { return vowelQ(BASIC_VOW, BASIC_VOW); },
      function () { return consQ(['ㄱ', 'ㄴ', 'ㄷ']); },
      function () { return consQ(['ㄹ', 'ㅁ', 'ㅂ']); },
      function () { return consQ(['ㅅ', 'ㅇ', 'ㅈ']); },
      function () { return consQ(['ㅊ', 'ㅋ', 'ㅌ']); },
      function () { return consQ(BASIC_CONS); },
      function () { return consQ(BASIC_CONS); },
      function () { return vowelQ(['ㅑ', 'ㅕ', 'ㅛ', 'ㅠ'], ['ㅑ', 'ㅕ', 'ㅛ', 'ㅠ', 'ㅏ', 'ㅓ']); },
      null,
      null
    ]
  };

  // ---- 직접 쓴 국어 문제 [질문, 정답, 오답...]  '그림|질문', '글¶질문' -----------
  var AUTH = {
    basic_hangul: {
      11: 'WORDS:basic11',
      12: [['🦆|그림에 맞는 낱말은?', '오리', '우리', '오라'], ['🌳|그림에 맞는 낱말은?', '나무', '너무', '나모'], ['“ㄱ + ㅏ”는 어떤 글자?', '가', '나', '다'], ['🔊 “우” 소리가 나는 모음은?', 'ㅜ', 'ㅗ', 'ㅓ'], ['🦋|그림에 맞는 낱말은?', '나비', '너비', '나보']]
    },
    grow_hangul: {
      1: 'WORDS:grow1', 2: 'WORDS:grow2', 3: 'WORDS:grow3', 4: 'WORDS:grow4', 5: 'WORDS:grow5', 6: 'WORDS:grow6', 7: 'WORDS:grow7', 8: 'WORDS:grow8',
      9: [['🐶🏃|그림에 맞는 문장은?', '강아지가 달려요.', '고양이가 자요.', '새가 노래해요.'], ['🐱💤|그림에 맞는 문장은?', '고양이가 자요.', '강아지가 달려요.', '물고기가 헤엄쳐요.'], ['🐦🎵|그림에 맞는 문장은?', '새가 노래해요.', '소가 풀을 먹어요.', '곰이 자요.'], ['🐟🌊|그림에 맞는 문장은?', '물고기가 헤엄쳐요.', '새가 날아요.', '토끼가 뛰어요.'], ['🧒🍦|그림에 맞는 문장은?', '아이가 아이스크림을 먹어요.', '아이가 책을 읽어요.', '아이가 잠을 자요.']],
      10: [['☀️|이 날씨를 바르게 쓴 것은?', '맑음', '비', '눈'], ['🌧️|이 날씨를 바르게 쓴 것은?', '비', '맑음', '바람'], ['그림일기에 쓰는 것은?', '날짜와 날씨', '친구 전화번호', '내일 할 일만'], ['느낌을 쓴 문장은?', '정말 재미있었다.', '공원에 갔다.', '오늘은 일요일이다.']],
      11: [['곰돌이는 꿀을 좋아해요. 오늘은 벌에게 꿀을 조금 나눠 달라고 부탁했어요.¶곰돌이가 좋아하는 것은?', '꿀', '당근', '생선'], ['곰돌이는 꿀을 좋아해요. 오늘은 벌에게 꿀을 조금 나눠 달라고 부탁했어요.¶곰돌이가 부탁한 동물은?', '벌', '토끼', '새'], ['토끼는 달리기를 좋아해요. 아침마다 언덕까지 뛰어갔다 와요.¶토끼가 좋아하는 것은?', '달리기', '수영', '노래'], ['토끼는 달리기를 좋아해요. 아침마다 언덕까지 뛰어갔다 와요.¶토끼는 언제 달리나요?', '아침마다', '밤마다', '비 올 때만']],
      12: [['📰|우리 집 신문에 쓸 소식으로 알맞은 것은?', '동생이 처음으로 걸었어요.', '하늘은 원래 파래요.', '1 더하기 1은 2예요.'], ['🐻|바르게 쓴 낱말은?', '곰', '곤', '공'], ['🌕|바르게 쓴 낱말은?', '달', '닥', '단'], ['🐔|바르게 쓴 낱말은?', '닭', '닥', '달'], ['🍎|바르게 쓴 낱말은?', '사과', '사고', '사가']]
    },
    master_hangul: {
      1: [['“토끼가 당근을 먹어요.”에서 ‘누가’에 해당하는 말은?', '토끼가', '당근을', '먹어요'], ['“토끼가 당근을 먹어요.”에서 ‘무엇을’에 해당하는 말은?', '당근을', '토끼가', '먹어요'], ['“아빠가 빵을 구워요.”에서 ‘어떻게 해요’에 해당하는 말은?', '구워요', '아빠가', '빵을'], ['뼈대가 다 있는 문장은?', '동생이 우유를 마셔요.', '우유를.', '동생이.']],
      2: [['“빨간 사과가 있어요.”에서 꾸며 주는 말은?', '빨간', '사과가', '있어요'], ['더 자세하게 꾸민 문장은?', '커다란 곰이 느릿느릿 걸어요.', '곰이 걸어요.', '곰.'], ['“___ 꽃이 피었어요.” 빈칸에 꾸며 주는 말은?', '노란', '달리는', '먹는'], ['“강아지가 ___ 짖어요.” 빈칸에 알맞은 말은?', '멍멍', '반짝반짝', '훨훨']],
      3: [['아기 거북이는 바다로 가고 싶었어요. 갈매기가 길을 알려 주었어요. 거북이는 드디어 바다에 도착했어요.¶아기 거북이가 가고 싶었던 곳은?', '바다', '산', '학교'], ['아기 거북이는 바다로 가고 싶었어요. 갈매기가 길을 알려 주었어요. 거북이는 드디어 바다에 도착했어요.¶길을 알려 준 동물은?', '갈매기', '토끼', '고양이'], ['아기 거북이는 바다로 가고 싶었어요. 갈매기가 길을 알려 주었어요. 거북이는 드디어 바다에 도착했어요.¶이야기는 어떻게 끝났나요?', '바다에 도착했어요', '길을 잃었어요', '잠이 들었어요']],
      4: [['일기에서 ‘느낌’을 쓴 문장은?', '정말 즐거운 하루였다.', '공원에 갔다.', '오늘은 토요일이다.'], ['일기에 쓰기 좋은 날씨 표현은?', '바람이 솔솔 불어 시원했다.', '나는 일곱 살이다.', '저녁은 카레였다.'], ['일기에는 어떤 일을 쓸까요?', '오늘 겪은 일', '내년에 할 일', '다른 사람의 비밀']],
      5: [['좋아하는 것을 소개하는 글에 들어가면 좋은 것은?', '좋아하는 까닭', '다른 사람 흉', '모르는 낱말'], ['🦕|공룡을 소개하는 문장으로 알맞은 것은?', '공룡은 아주 오래전에 살았던 동물이에요.', '공룡은 우리 집 강아지예요.', '공룡은 어제 태어났어요.'], ['🍓|딸기를 소개한 문장은?', '딸기는 빨갛고 새콤달콤한 과일이에요.', '딸기는 파랗고 딱딱한 돌이에요.', '딸기는 하늘을 나는 새예요.']],
      6: [['🐸|개구리가 뛰는 모양은?', '폴짝폴짝', '훨훨', '뒤뚱뒤뚱'], ['🦆|오리가 걷는 모양은?', '뒤뚱뒤뚱', '깡충깡충', '쌩쌩'], ['🚗|자동차가 빨리 달리는 모양은?', '쌩쌩', '엉금엉금', '살금살금'], ['소리를 흉내 낸 말은?', '쾅쾅', '반짝반짝', '데굴데굴']],
      7: [['편지의 순서로 알맞은 것은?', '받는 사람 → 하고 싶은 말 → 보내는 사람', '보내는 사람 → 날씨 → 받는 사람', '하고 싶은 말 → 받는 사람 → 끝'], ['아빠께 쓰는 편지의 첫 줄은?', '사랑하는 아빠께', '아빠 올림', '아빠 안녕히'], ['고마운 마음이 들어간 문장은?', '놀아 주셔서 고맙습니다.', '놀아 주세요.', '놀기 싫어요.']],
      8: [['토끼와 거북이가 달리기를 했어요. 토끼는 낮잠을 자다가 졌어요.¶원래 이야기의 결말은?', '거북이가 이겼어요', '토끼가 이겼어요', '둘 다 잠들었어요'], ['토끼와 거북이가 달리기를 했어요. 토끼는 낮잠을 자다가 졌어요.¶결말을 새롭게 바꾼 것은?', '토끼가 낮잠을 참고 거북이와 함께 들어왔어요.', '토끼는 낮잠을 자다 졌어요.', '토끼와 거북이가 달리기를 했어요.'], ['결말이란 무엇일까요?', '이야기의 끝 부분', '이야기의 제목', '책의 표지']],
      9: [['이유를 붙여 말한 것은?', '나는 겨울이 좋아. 왜냐하면 눈썰매를 탈 수 있거든.', '나는 겨울이 좋아.', '겨울이다.'], ['“우산을 챙겼어요. 왜냐하면 ___” 알맞은 것은?', '비가 올 것 같았기 때문이에요.', '해가 쨍쨍했기 때문이에요.', '배가 고팠기 때문이에요.'], ['이유를 말할 때 쓰는 말은?', '왜냐하면', '그리고', '그러면']],
      10: [['다람쥐는 가을에 도토리를 모아 땅에 묻어요. 겨울에 먹을 것이 없을 때 꺼내 먹어요. 다 찾지 못한 도토리는 봄에 싹이 터요.¶다람쥐가 모으는 것은?', '도토리', '사과', '당근'], ['다람쥐는 가을에 도토리를 모아 땅에 묻어요. 겨울에 먹을 것이 없을 때 꺼내 먹어요. 다 찾지 못한 도토리는 봄에 싹이 터요.¶도토리를 묻는 까닭은?', '겨울에 먹으려고', '친구에게 주려고', '놀이하려고'], ['다람쥐는 가을에 도토리를 모아 땅에 묻어요. 겨울에 먹을 것이 없을 때 꺼내 먹어요. 다 찾지 못한 도토리는 봄에 싹이 터요.¶찾지 못한 도토리는 어떻게 되나요?', '봄에 싹이 터요', '사라져요', '돌이 돼요']],
      11: [['🐔|바르게 쓴 낱말은?', '닭', '닥', '달'], ['🌸|바르게 쓴 낱말은?', '꽃', '꼿', '꼳'], ['🍃|바르게 쓴 낱말은?', '나뭇잎', '나무잎', '나묻잎'], ['🧑‍⚕️|바르게 쓴 낱말은?', '의사', '으사', '이사']],
      12: [['“파란 하늘”에서 꾸며 주는 말은?', '파란', '하늘', '파란 하늘 전체'], ['이유를 말할 때 쓰는 말은?', '왜냐하면', '그런데', '그리고'], ['편지 끝에 보내는 사람을 쓰는 말은?', '은우 올림', '은우에게', '안녕하세요'], ['🐸|개구리가 뛰는 모양은?', '폴짝폴짝', '훨훨', '뒤뚱뒤뚱']]
    },
    master_nonsul: {
      3: [['이야기에 꼭 필요한 것은?', '주인공', '가격표', '전화번호'], ['주인공을 소개한 문장은?', '용감한 꼬마 기사 토토는 겁쟁이 용을 도와요.', '오늘은 비가 와요.', '책은 무거워요.'], ['이야기의 ‘끝’에 어울리는 문장은?', '모두 행복하게 웃었어요.', '옛날 옛적에 토토가 살았어요.', '그런데 큰일이 생겼어요.']],
      6: [['“만약에” 이야기로 알맞은 것은?', '만약에 내가 새라면 하늘을 날 거야.', '나는 어제 밥을 먹었어.', '새는 날개가 있어.'], ['상상한 내용은?', '구름 위에 집을 지었어요.', '아침에 세수를 했어요.', '학교에 갔어요.'], ['“만약에 투명 인간이 된다면?” 뒤에 이어질 말은?', '몰래 친구에게 깜짝 선물을 놓을 거야.', '물은 투명해.', '인간은 사람이야.']],
      9: [['의견에 이유를 붙인 것은?', '놀이터를 더 만들면 좋겠어요. 아이들이 마음껏 놀 수 있으니까요.', '놀이터.', '놀이터는 재미있다.'], ['의견을 말하는 문장은?', '공원에 쓰레기통을 더 놓으면 좋겠어요.', '공원에 나무가 있어요.', '공원은 넓어요.'], ['좋은 의견은 어떤 의견일까요?', '모두에게 도움이 되는 의견', '나만 좋은 의견', '이유가 없는 의견']],
      12: [['독서 신문에 들어가면 좋은 것은?', '책 제목, 줄거리, 내 생각', '가족 전화번호', '오늘 날씨만'], ['줄거리를 쓴 문장은?', '아기 곰이 길을 잃었다가 엄마를 다시 만나요.', '이 책은 정말 좋아요!', '책은 30쪽이에요.'], ['신문 기사 제목으로 알맞은 것은?', '「아기 곰의 모험」을 소개합니다', '우리 집 주소', '3 더하기 4는 7']]
    },
    elem1_kor: {
      1: [['연필은 몇 손가락으로 잡을까요?', '세 손가락', '한 손가락', '다섯 손가락 모두'], ['책을 읽을 때 바른 자세는?', '허리를 펴고 앉아요', '엎드려서 읽어요', '누워서 읽어요'], ['자음 순서가 맞는 것은?', 'ㄱ ㄴ ㄷ ㄹ', 'ㄱ ㄷ ㄴ ㄹ', 'ㄴ ㄱ ㄹ ㄷ'], ['모음 순서가 맞는 것은?', 'ㅏ ㅑ ㅓ ㅕ', 'ㅏ ㅓ ㅑ ㅕ', 'ㅓ ㅏ ㅕ ㅑ']],
      2: [['ㄱ의 이름은?', '기역', '기윽', '가'], ['ㄷ의 이름은?', '디귿', '디읃', '다'], ['ㅅ의 이름은?', '시옷', '시읏', '사'], ['‘히읗’은 어떤 자음일까요?', 'ㅎ', 'ㅇ', 'ㅌ'], ['‘지읒’은 어떤 자음일까요?', 'ㅈ', 'ㅊ', 'ㅅ']],
      3: [['🌙|바르게 쓴 낱말은?', '달', '닥', '단'], ['📚|바르게 쓴 낱말은?', '책', '첵', '채'], ['🐻|바르게 쓴 낱말은?', '곰', '곤', '고'], ['받침은 글자의 어디에 쓸까요?', '아래쪽', '위쪽', '왼쪽'], ['🍚|바르게 쓴 낱말은?', '밥', '밮', '바']],
      4: [['설명하는 문장의 끝에 찍는 부호는?', '마침표(.)', '쉼표(,)', '물음표(?)'], ['바른 문장은?', '나는 사과를 먹어요.', '나는 먹어요 사과를.', '사과를 나는 먹어요를.'], ['낱말을 바르게 이은 문장은?', '고양이가 잠을 자요.', '고양이가 자요 잠을.', '잠을 고양이가 요자.'], ['“동생이 ___ 웃어요.” 빈칸에 알맞은 말은?', '방긋', '쿵쿵', '멍멍']],
      5: [['바르게 띄어 쓴 것은?', '아버지가 방에 들어가신다.', '아버지 가방에 들어가신다.', '아버지가방에 들어가신다.'], ['바르게 띄어 쓴 것은?', '나는 학교에 가요.', '나는학교에 가요.', '나는 학교에가요.'], ['바르게 띄어 쓴 것은?', '엄마와 공원에 갔어요.', '엄마와공원에 갔어요.', '엄마 와 공원 에 갔어요.'], ['바르게 띄어 쓴 것은?', '동생이 밥을 먹어요.', '동생이밥을 먹어요.', '동생이 밥을먹어요.']],
      6: [['물어보는 문장 끝에 쓰는 부호는?', '물음표(?)', '마침표(.)', '쉼표(,)'], ['놀라거나 기쁠 때 쓰는 부호는?', '느낌표(!)', '물음표(?)', '쉼표(,)'], ['“너는 몇 살이니_” 빈칸에 알맞은 부호는?', '?', '.', '!'], ['“와, 정말 멋지다_” 빈칸에 알맞은 부호는?', '!', '?', ','], ['“사과_ 배, 귤을 샀어요.” 빈칸에 알맞은 부호는?', ',', '?', '!']],
      7: [['일기에 꼭 쓰지 않아도 되는 것은?', '친구의 전화번호', '날짜', '날씨'], ['일기에 쓰기 좋은 내용은?', '오늘 겪은 일과 생각', '내일 일기 예보', '다른 사람의 비밀'], ['“오늘은 비가 와서 ___” 이어질 말로 알맞은 것은?', '우산을 쓰고 학교에 갔다.', '해가 쨍쨍했다.', '눈사람을 만들었다.'], ['일기에 쓰는 날씨 표현으로 알맞은 것은?', '하늘이 맑고 바람이 시원했다.', '나는 밥을 먹었다.', '친구 이름은 민수다.']],
      8: [['고양이는 수염으로 길의 넓이를 알아요. 고양이는 밤에도 눈이 잘 보여요.¶이 글은 무엇을 설명하나요?', '고양이', '강아지', '수염 가게'], ['고양이는 수염으로 길의 넓이를 알아요. 고양이는 밤에도 눈이 잘 보여요.¶고양이가 수염으로 아는 것은?', '길의 넓이', '날씨', '시간'], ['설명하는 글은 어떤 글일까요?', '사실을 알려 주는 글', '상상한 이야기', '누군가에게 보내는 편지']],
      9: [['민지는 아끼던 풍선을 놓쳤어요. 풍선은 하늘로 날아가 버렸어요. 민지는 눈물이 났어요.¶민지의 마음은?', '슬퍼요', '신나요', '자랑스러워요'], ['민지는 아끼던 풍선을 놓쳤어요. 풍선은 하늘로 날아가 버렸어요. 민지는 눈물이 났어요.¶민지는 왜 그런 마음이 들었나요?', '풍선을 놓쳐서', '선물을 받아서', '친구와 놀아서'], ['준호는 처음으로 자전거를 혼자 탔어요. 준호는 “야호!” 하고 외쳤어요.¶준호의 마음은?', '기뻐요', '무서워요', '속상해요']],
      10: [['일이 일어난 차례로 바른 것은?', '일어나기 → 세수하기 → 아침 먹기', '아침 먹기 → 일어나기 → 세수하기', '세수하기 → 아침 먹기 → 일어나기'], ['차례를 나타내는 말이 아닌 것은?', '파랗다', '먼저', '그다음'], ['라면 끓이기 차례로 바른 것은?', '물 끓이기 → 면 넣기 → 그릇에 담기', '면 넣기 → 그릇에 담기 → 물 끓이기', '그릇에 담기 → 물 끓이기 → 면 넣기'], ['“먼저 손을 씻고, ___ 밥을 먹어요.” 빈칸에 알맞은 말은?', '그다음에', '어제', '왜냐하면']],
      11: [['책을 소개할 때 들어가면 좋은 것은?', '책 제목과 재미있는 부분', '책의 가격만', '책의 무게'], ['“이 책을 추천해요. ___ 주인공이 용감하기 때문이에요.” 빈칸은?', '왜냐하면', '그래서', '그러나'], ['책 제목을 알 수 있는 곳은?', '책의 표지', '책의 마지막 쪽 숫자', '책갈피'], ['책을 쓴 사람을 부르는 말은?', '작가', '독자', '주인공']],
      12: [['물어보는 문장에 쓰는 부호는?', '?', '.', '!'], ['바르게 띄어 쓴 것은?', '나는 책을 읽어요.', '나는책을 읽어요.', '나는 책을읽어요.'], ['ㄹ의 이름은?', '리을', '리읕', '라'], ['📕|바르게 쓴 낱말은?', '책', '첵', '챈'], ['차례를 나타내는 말은?', '그다음에', '반짝반짝', '빨갛다']]
    },
    elem1_vocab: {
      1: [['🏃|뛰어노는 넓은 곳은?', '운동장', '교실', '도서관'], ['📚|책을 빌리는 곳은?', '도서관', '보건실', '급식실'], ['🤒|아플 때 가는 곳은?', '보건실', '도서관', '운동장'], ['🍱|학교에서 점심을 먹는 것을 뭐라고 할까요?', '급식', '숙제', '소풍'], ['👩‍🏫|학교에서 가르쳐 주시는 분은?', '선생님', '친구', '이웃']],
      2: [['⚽|공의 모양을 나타내는 말은?', '둥글다', '뾰족하다', '네모나다'], ['✏️|연필 끝처럼 날카로운 모양은?', '뾰족하다', '둥글다', '말랑하다'], ['🥞|팬케이크처럼 얇고 판판한 모양은?', '납작하다', '뾰족하다', '길쭉하다'], ['📦|상자의 모양은?', '네모나다', '둥글다', '뾰족하다'], ['🥖|바게트 빵처럼 긴 모양은?', '길쭉하다', '납작하다', '둥글다']],
      3: [['🐶|강아지가 짖는 소리는?', '멍멍', '야옹', '꿀꿀'], ['🐢|천천히 기어가는 모양은?', '엉금엉금', '깡충깡충', '훨훨'], ['🐰|토끼가 뛰는 모양은?', '깡충깡충', '엉금엉금', '살금살금'], ['⭐|별이 빛나는 모양은?', '반짝반짝', '쿵쿵', '주룩주룩'], ['🌧️|비가 많이 오는 소리는?', '주룩주룩', '반짝반짝', '방긋방긋']],
      4: [['‘길다’의 반대말은?', '짧다', '높다', '크다'], ['‘기쁘다’와 비슷한 말은?', '즐겁다', '슬프다', '무섭다'], ['‘덥다’의 반대말은?', '춥다', '따뜻하다', '밝다'], ['‘크다’의 반대말은?', '작다', '넓다', '많다'], ['‘예쁘다’와 비슷한 말은?', '아름답다', '더럽다', '무겁다']],
      5: [['🐘🐭|더 무거운 동물은?', '코끼리', '생쥐', '둘이 같아요'], ['🦒🐰🐶|이 중에서 키가 가장 큰 동물은?', '기린', '토끼', '강아지'], ['“더”를 넣어 바르게 비교한 문장은?', '기차가 자동차보다 더 길어요.', '기차가 자동차 더 길어요보다.', '더 기차가 길어요 자동차.'], ['세 가지 이상을 비교할 때 쓰는 말은?', '가장', '조금', '아까']],
      6: [['✏️|연필을 세는 말은?', '자루', '마리', '권'], ['📚|책을 세는 말은?', '권', '장', '대'], ['🐱|고양이를 세는 말은?', '마리', '개', '송이'], ['🚗|자동차를 세는 말은?', '대', '마리', '켤레'], ['🌸|꽃을 세는 말은?', '송이', '대', '권'], ['👟|신발 두 짝을 함께 세는 말은?', '켤레', '자루', '마리']],
      7: [['☀️|이 날씨는?', '맑음', '비', '눈'], ['🌧️|이 날씨는?', '비', '맑음', '바람'], ['❄️|하늘에서 하얗게 내리는 것은?', '눈', '비', '안개'], ['☁️|하늘에 떠 있는 하얀 것은?', '구름', '눈', '무지개'], ['🌈|비 온 뒤 하늘에 뜨는 일곱 빛깔은?', '무지개', '번개', '구름']],
      8: [['🐄|“음매” 하고 우는 동물은?', '소', '말', '양'], ['🐟|물속에서 아가미로 숨 쉬는 동물은?', '물고기', '새', '개'], ['🐦|날개로 하늘을 나는 동물은?', '새', '물고기', '소'], ['🐎|사람을 태우고 달리는 동물은?', '말', '양', '물고기'], ['🐑|털로 옷감을 만드는 동물은?', '양', '개', '물고기']],
      9: [['🎁|선물을 받았을 때 마음은?', '기쁘다', '슬프다', '화나다'], ['😢|좋아하는 장난감이 망가졌을 때 마음은?', '속상하다', '신나다', '자랑스럽다'], ['😰|무서운 꿈을 꿨을 때 마음은?', '무섭다', '기쁘다', '시원하다'], ['🏅|상을 받았을 때 마음은?', '자랑스럽다', '외롭다', '속상하다'], ['😠|동생이 내 그림을 찢었을 때 마음은?', '화가 나다', '고맙다', '즐겁다']],
      10: [['오늘의 하루 전 날은?', '어제', '내일', '모레'], ['오늘의 다음 날은?', '내일', '어제', '그제'], ['🌅|해가 뜨는 때는?', '아침', '저녁', '밤'], ['‘내일’의 다음 날은?', '모레', '어제', '오늘'], ['🌙|달이 뜨고 잠을 자는 때는?', '밤', '아침', '점심']],
      11: [['“목이 말라서 물을 벌컥벌컥 마셨어요.” 벌컥벌컥의 뜻은?', '한꺼번에 많이 마시는 모양', '조금씩 마시는 모양', '마시지 않는 모양'], ['“동생이 울음을 뚝 그쳤어요.” 뚝의 뜻은?', '갑자기 멈추는 모양', '크게 우는 모양', '천천히 걷는 모양'], ['“배가 고파서 꼬르륵 소리가 났어요.” 꼬르륵은?', '배에서 나는 소리', '문 닫는 소리', '바람 소리'], ['“먼 길을 걸어서 고단했어요.” 고단하다의 뜻은?', '몸이 지쳐서 힘들다', '아주 신나다', '배가 부르다']],
      12: [['‘높다’의 반대말은?', '낮다', '길다', '많다'], ['🐱|고양이를 세는 말은?', '마리', '권', '대'], ['🐸|개구리가 뛰는 모양은?', '폴짝폴짝', '엉금엉금', '주룩주룩'], ['오늘의 다음 날은?', '내일', '어제', '모레'], ['🎁|선물을 받았을 때 마음은?', '기쁘다', '슬프다', '무섭다']]
    },
    elem1_nonsul: {
      1: [['자기소개 글에 들어가면 좋은 내용은?', '이름과 좋아하는 것', '어제 먹은 반찬 개수', '친구의 비밀'], ['자기소개 첫 문장으로 알맞은 것은?', '안녕, 나는 은찬이야.', '어제 비가 왔어.', '밥은 맛있어.'], ['“나는 축구를 좋아해요. ___” 이어지는 문장은?', '친구와 함께 뛰는 게 신나기 때문이에요.', '하늘은 파래요.', '어제 비가 왔어요.'], ['소개 글을 발표할 때 바른 태도는?', '친구들을 보며 또박또박 말해요', '작은 목소리로 빨리 말해요', '바닥만 보고 말해요']],
      2: [['물건을 설명할 때 쓰면 좋은 것은?', '모양, 색, 쓰임', '물건의 이름만', '가격만'], ['🍎|사과를 설명한 문장은?', '둥글고 빨간 과일이에요.', '네모나고 파란 장난감이에요.', '길고 노란 연필이에요.'], ['“이것은 둥글고, 발로 차며 놀아요.” 무엇일까요?', '공', '책', '숟가락'], ['✂️|가위의 쓰임을 설명한 문장은?', '종이를 자를 때 써요.', '밥을 먹을 때 써요.', '물을 마실 때 써요.']],
      3: [['그림일기 세 문장의 순서로 알맞은 것은?', '한 일 → 자세한 일 → 느낌', '느낌 → 날씨 → 이름', '이름 → 나이 → 주소'], ['느낌을 쓴 문장은?', '바다에 가서 정말 신났다.', '오늘은 일요일이다.', '바다에 갔다.'], ['“동물원에 갔다.” 다음에 올 자세한 문장은?', '기린이 긴 목으로 나뭇잎을 먹었다.', '나는 일곱 살이다.', '내일은 월요일이다.']],
      4: [['이유를 말할 때 쓰는 말은?', '왜냐하면', '그리고', '그런데'], ['“나는 여름이 좋아요. 왜냐하면 ___” 알맞은 것은?', '물놀이를 할 수 있기 때문이에요.', '눈사람을 만들 수 있기 때문이에요.', '책이 두껍기 때문이에요.'], ['이유가 들어 있는 문장은?', '비가 와서 우산을 썼어요.', '나는 우산이 있어요.', '우산은 파래요.']],
      5: [['편지의 순서로 알맞은 것은?', '받는 사람 → 하고 싶은 말 → 보내는 사람', '보내는 사람 → 받는 사람 → 날짜만', '하고 싶은 말 → 끝 → 처음'], ['편지 첫 줄로 알맞은 것은?', '사랑하는 엄마께', '은찬이 올림', '안녕히 계세요'], ['편지 끝에 보내는 사람을 쓸 때 알맞은 것은?', '은찬이 올림', '할머니께', '안녕하세요'], ['고마운 마음을 전하는 문장은?', '맛있는 밥을 해 주셔서 감사해요.', '밥을 빨리 주세요.', '밥이 싫어요.']],
      6: [['물어보는 문장은?', '공룡은 왜 사라졌을까?', '공룡은 컸다.', '공룡을 좋아한다.'], ['“너는 사과를 좋아한다.”를 묻는 문장으로 바꾼 것은?', '너는 사과를 좋아하니?', '너는 사과를 좋아한다!', '너는 사과, 좋아한다.'], ['궁금한 것을 물어볼 때 쓰는 말이 아닌 것은?', '그래서', '왜', '어떻게']],
      7: [['겪은 일을 쓸 때 들어갈 것은?', '언제, 어디서, 무엇을 했는지', '내일 할 일만', '친구 집 주소'], ['‘언제’를 나타내는 말은?', '어제 저녁에', '공원에서', '친구와'], ['‘어디서’를 나타내는 말은?', '놀이터에서', '토요일에', '신나게']],
      8: [['🐘|코끼리를 설명한 문장은?', '코가 길고 몸집이 커요.', '목이 길고 무늬가 있어요.', '날개가 있어 하늘을 날아요.'], ['🦒|기린을 설명한 문장은?', '목이 아주 길어요.', '코가 아주 길어요.', '물속에서 살아요.'], ['동물을 설명하는 글에 어울리지 않는 문장은?', '나는 코끼리를 만나는 꿈을 꾸었다.', '코끼리는 풀을 먹어요.', '코끼리는 무리 지어 살아요.']],
      9: [['주인공에게 쓰는 편지 첫 줄은?', '용감한 아기 돼지에게', '아기 돼지 올림', '안녕히 계세요'], ['주인공에게 하고 싶은 말로 알맞은 것은?', '힘든 일에도 포기하지 않아서 멋졌어.', '책은 몇 쪽이야?', '나는 밥을 먹었어.'], ['편지에서 응원하는 마음을 나타낸 말은?', '힘내, 응원할게!', '어디야, 몇 시야?', '빨리, 얼른!']],
      10: [['차례 글에 쓰는 말이 아닌 것은?', '반짝반짝', '먼저', '마지막으로'], ['양치하기 차례로 알맞은 것은?', '칫솔에 치약 짜기 → 이 닦기 → 입 헹구기', '입 헹구기 → 치약 짜기 → 이 닦기', '이 닦기 → 입 헹구기 → 치약 짜기'], ['“마지막으로” 뒤에 올 말로 알맞은 것은?', '그릇을 정리했어요.', '이제 시작했어요.', '처음에 손을 씻었어요.']],
      11: [['독서 감상문에 들어가는 것은?', '책 내용과 나의 생각', '책의 가격', '책을 산 가게 이름'], ['생각이나 느낌을 쓴 문장은?', '주인공이 친구를 도와서 감동했다.', '이 책은 50쪽이다.', '책 표지는 파란색이다.'], ['감상문 제목으로 알맞은 것은?', '「용감한 아기 돼지」를 읽고', '오늘 날씨', '우리 집 주소']],
      12: [['나에게 쓰는 편지에 알맞은 문장은?', '한 학기 동안 열심히 해서 자랑스러워.', '너는 누구니?', '빨리 집에 가.'], ['다짐을 나타내는 문장은?', '2학기에는 책을 더 많이 읽을 거야.', '어제는 비가 왔어.', '책은 재미있었어.'], ['나에게 쓰는 편지의 받는 사람은?', '나', '선생님', '이웃']]
    }
  };

  function authQs(list) {
    if (typeof list === 'string' && list.indexOf('WORDS:') === 0) return wordQs(WORDS[list.slice(6)]);
    return list.map(function (it) {
      var q = it[0], extra = {};
      if (q.indexOf('¶') >= 0) { var sp = q.split('¶'); extra.passage = sp[0]; q = sp[1]; extra.say = sp[0] + ' ' + sp[1]; }
      else if (q.indexOf('|') > 0 && q.indexOf('|') < 12) { var p = q.split('|'); extra.visual = '<div class="sq-pic">' + p[0] + '</div>'; q = p[1]; }
      return mk(q, it[1], it.slice(2), extra);
    });
  }

  // ---- 한자 --------------------------------------------------------------
  var HANJA = {
    '一': '한 일', '二': '두 이', '三': '석 삼', '四': '넉 사', '五': '다섯 오', '六': '여섯 륙', '七': '일곱 칠', '八': '여덟 팔', '九': '아홉 구', '十': '열 십', '百': '일백 백',
    '人': '사람 인', '口': '입 구', '目': '눈 목', '耳': '귀 이', '手': '손 수', '足': '발 족', '山': '메 산', '水': '물 수', '火': '불 화', '木': '나무 목', '金': '쇠 금', '土': '흙 토',
    '日': '날 일', '月': '달 월', '大': '큰 대', '小': '작을 소', '上': '윗 상', '下': '아래 하', '中': '가운데 중', '父': '아비 부', '母': '어미 모', '子': '아들 자', '女': '여자 녀',
    '兄': '형 형', '弟': '아우 제', '林': '수풀 림', '森': '수풀 삼', '東': '동녘 동', '西': '서녘 서', '南': '남녘 남', '北': '북녘 북', '天': '하늘 천', '地': '땅 지',
    '白': '흰 백', '青': '푸를 청', '赤': '붉을 적', '雨': '비 우', '雪': '눈 설', '風': '바람 풍', '雲': '구름 운', '犬': '개 견', '牛': '소 우', '馬': '말 마', '羊': '양 양',
    '魚': '물고기 어', '鳥': '새 조', '心': '마음 심', '力': '힘 력', '正': '바를 정', '直': '곧을 직', '先': '먼저 선', '生': '날 생', '學': '배울 학', '校': '학교 교', '入': '들 입', '出': '날 출'
  };
  var HANJA_KEYS = Object.keys(HANJA);
  function hanjaOf(title) {
    if (/一\s*~\s*十/.test(title)) return ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    return uniq((title.match(/[一-鿿]/g) || []).filter(function (c) { return HANJA[c]; }));
  }
  function hanjaSet(stage, wi) {
    var own = hanjaOf(stage.weeks[wi].hanja.title);
    if (own.length >= 2) return { set: own, review: false };
    var all = [];
    for (var i = 0; i <= wi; i++) if (stage.weeks[i].hanja) all = all.concat(hanjaOf(stage.weeks[i].hanja.title));
    all = uniq(all);
    return { set: all.length >= 3 ? all : HANJA_KEYS.slice(0, 10), review: true };
  }
  function hanjaQs(stage, wi, n) {
    var hs = hanjaSet(stage, wi), set = hs.set, qs = [];
    var order = shuffle(set);
    for (var i = 0; i < n; i++) {
      var c = order[i % order.length];
      var pool = shuffle(set.filter(function (x) { return x !== c; }).concat(shuffle(HANJA_KEYS.filter(function (x) { return x !== c && set.indexOf(x) < 0; })).slice(0, 3)));
      var w = pool.slice(0, 2);
      if (i % 2 === 0) qs.push(mk('이 한자의 뜻과 소리는?', HANJA[c], w.map(function (x) { return HANJA[x]; }), { visual: '<div class="sq-hanja">' + c + '</div>', say: '이 한자의 뜻과 소리를 골라요.' }));
      else qs.push(mk('“' + HANJA[c] + '”을(를) 나타내는 한자는?', c, w, { big: true, say: HANJA[c] + ', 를 나타내는 한자를 골라요.' }));
    }
    return qs;
  }

  // ---- 칠교 --------------------------------------------------------------
  var CHILGYO = [
    function () { return mk('칠교 조각은 모두 몇 개일까요?', 7, [5, 9]); },
    function () { return mk('칠교 조각 중 삼각형은 몇 개일까요?', 5, [3, 7]); },
    function () { return mk('이 칠교 조각의 이름은?', '평행사변형', ['정사각형', '삼각형'], { visual: shapeSvg('para', rnd(0, 3) * 30) }); },
    function () { return mk('이 칠교 조각의 이름은?', '정사각형', ['평행사변형', '삼각형'], { visual: shapeSvg('sq', 45) }); },
    function () { return mk('작은 삼각형 2개를 붙여서 만들 수 없는 모양은?', '동그라미', ['정사각형', '큰 삼각형']); },
    function () { return mk('칠교 조각 중 가장 큰 조각은?', '큰 삼각형', ['정사각형', '평행사변형']); },
    function () { return mk('칠교 조각 중 정사각형은 몇 개일까요?', 1, [2, 3]); },
    function () { return mk('네 변의 길이가 모두 같은 칠교 조각은?', '정사각형', ['평행사변형', '큰 삼각형']); },
    function () { return mk('곧은 선(변)이 3개인 조각은?', '삼각형', ['정사각형', '평행사변형']); },
    function () { return mk('평행사변형은 변이 몇 개일까요?', 4, [3, 5]); },
    function () {
      var r = rnd(1, 3) * 90;
      var q = mk('왼쪽 조각을 돌리면 어느 것과 같아질까요?', shapeSvg('bigtri', r), [shapeSvg('para', 0), shapeSvg('sq', 0)], { visual: shapeSvg('bigtri', 0) });
      return q;
    },
    function () { return mk('칠교 조각 중 크기가 같은 큰 삼각형은 몇 개일까요?', 2, [1, 3]); }
  ];

  // ---- 두뇌 톡톡 ------------------------------------------------------------
  var CATS = { fruit: ['🍎', '🍌', '🍇', '🍓', '🍑', '🍐', '🍉'], animal: ['🐶', '🐱', '🐰', '🐻', '🐼', '🦊', '🐯'], ride: ['🚗', '🚌', '🚲', '🚂', '✈️', '🚀', '🚒'], wear: ['👕', '👖', '🧦', '🧢', '👗', '🧤', '👟'] };
  var B = {};
  B.memory = function (p) {
    var n = p.n || 3, all = shuffle(OBJ.concat(ANIMALS));
    var shown = all.slice(0, n), unseen = all.slice(n, n + 3);
    var ans = pick(shown);
    return mk('방금 본 그림 중에 있었던 것은?', ans, unseen.slice(0, 2), { memo: shown, say: '방금 본 그림 중에 있었던 것을 골라요.' });
  };
  B.odd = function () {
    var keys = shuffle(Object.keys(CATS));
    var three = shuffle(CATS[keys[0]]).slice(0, 3), one = pick(CATS[keys[1]]);
    var q = mk('하나만 다른 무리예요. 다른 하나는?', one, three);
    return q;
  };
  B.same = function () {
    var set = shuffle(ANIMALS).slice(0, 3);
    var t = set.join('');
    var w1 = [set[1], set[0], set[2]].join(''), w2 = [set[0], set[2], set[1]].join('');
    return mk('위의 그림과 순서까지 똑같은 것은?', t, [w1, w2], { visual: '<div class="sq-row">' + set.map(function (e) { return '<span>' + e + '</span>'; }).join('') + '</div>' });
  };
  B.shadow = function () {
    var set = shuffle(ANIMALS.concat(CATS.ride)).slice(0, 3);
    return mk('그림자의 주인은 누구일까요?', set[0], set.slice(1), { visual: '<div class="sq-pic sq-shadow">' + set[0] + '</div>' });
  };
  B.pattern = function (p) { return M.pattern(p); };
  B.seq = function (p) { return M.seqRule(p); };
  B.sudoku = function () {
    var base = [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]];
    var perm = shuffle([1, 2, 3, 4]);
    var g = base.map(function (r) { return r.map(function (v) { return perm[v - 1]; }); });
    if (Math.random() < 0.5) g = g.map(function (r) { return r.slice().reverse(); });
    var r = rnd(0, 3), c = rnd(0, 3), ans = g[r][c];
    var v = '<div class="sq-sudoku">';
    g.forEach(function (row, i) { row.forEach(function (x, j) { v += '<span' + ((j === 1 || i === 1) ? ' class="' + (j === 1 ? 'br ' : '') + (i === 1 ? 'bb' : '') + '"' : '') + '>' + (i === r && j === c ? '?' : x) + '</span>'; }); });
    v += '</div>';
    return mk('가로줄, 세로줄, 네모 칸에 1~4가 한 번씩! ?에 들어갈 수는?', ans, [1, 2, 3, 4].filter(function (x) { return x !== ans; }).slice(0, 3), { visual: v });
  };
  function brainGens(stageId, title) {
    var small = stageId === 'basic';
    var memN = { basic: 3, grow: 4, master: 5, elem1: 5 }[stageId];
    var all = [[B.memory, { n: memN }], [B.odd, {}], [B.same, {}], [B.shadow, {}], [B.pattern, { hard: !small }]];
    if (!small) all.push([B.seq, { steps: stageId === 'grow' ? [1, 2] : [2, 5, 10] }]);
    if (stageId === 'master' || stageId === 'elem1') all.push([B.sudoku, {}]);
    var focus = [];
    if (/기억|장보기|쇼핑/.test(title)) focus.push([B.memory, { n: memN }]);
    if (/스도쿠/.test(title)) focus.push([B.sudoku, {}]);
    if (/규칙|수열|구슬/.test(title)) focus.push([B.pattern, { hard: !small }]);
    if (/그림자/.test(title)) focus.push([B.shadow, {}]);
    if (/틀린|짝|같은|거울/.test(title)) focus.push([B.same, {}]);
    if (/분류|스무고개/.test(title)) focus.push([B.odd, {}]);
    if (/숫자|수 피라미드|빙고/.test(title)) focus.push([B.seq, { steps: [1, 2, 5] }]);
    return { all: all, focus: focus };
  }

  // ---- 언어 톡톡 ------------------------------------------------------------
  var LANG = {
    endword: [['기차', '차표', '사과', '나무'], ['사과', '과자', '오리', '바다'], ['나무', '무지개', '사자', '포도'], ['오리', '리본', '나비', '가방'], ['바다', '다리', '고래', '모자'], ['우유', '유리', '감자', '토끼'], ['자두', '두부', '나비', '사자'], ['가방', '방석', '오리', '하늘'], ['모자', '자석', '구두', '나비']].map(function (x) {
      return function () { return mk('끝말잇기! “' + x[0] + '” 다음에 올 수 있는 낱말은?', x[1], x.slice(2), { visual: bigText(x[0] + ' → ?') }); };
    }),
    opposite: [['크다', '작다', '높다', '길다'], ['길다', '짧다', '크다', '많다'], ['많다', '적다', '길다', '무겁다'], ['뜨겁다', '차갑다', '밝다', '넓다'], ['높다', '낮다', '길다', '적다'], ['무겁다', '가볍다', '작다', '짧다'], ['밝다', '어둡다', '작다', '높다'], ['빠르다', '느리다', '크다', '가깝다'], ['열다', '닫다', '먹다', '가다'], ['웃다', '울다', '자다', '앉다']].map(function (x) {
      return function () { return mk('“' + x[0] + '”의 반대말은?', x[1], x.slice(2), { visual: bigText(x[0] + ' ↔ ?') }); };
    }),
    onomato: [['🐶', '멍멍', '야옹', '꿀꿀'], ['🐱', '야옹', '멍멍', '음매'], ['🐷', '꿀꿀', '꽥꽥', '멍멍'], ['🦆', '꽥꽥', '짹짹', '음매'], ['🐮', '음매', '꿀꿀', '야옹'], ['🐤', '삐약삐약', '어흥', '음매'], ['🐯', '어흥', '짹짹', '꿀꿀'], ['🐸', '개굴개굴', '멍멍', '짹짹']].map(function (x) {
      return function () { return mk('이 동물은 어떻게 울까요?', x[1], x.slice(2), { visual: '<div class="sq-pic">' + x[0] + '</div>' }); };
    }).concat([
      function () { return mk('🐰 토끼가 뛰는 모양은?', '깡충깡충', ['엉금엉금', '뒤뚱뒤뚱']); },
      function () { return mk('🐢 거북이가 기어가는 모양은?', '엉금엉금', ['깡충깡충', '쌩쌩']); },
      function () { return mk('⭐ 별이 빛나는 모양은?', '반짝반짝', ['주룩주룩', '쿵쿵']); }
    ]),
    firstsound: [['🦁', '사자', '🍎 사과', '🐻 곰', '🍇 포도'], ['🦋', '나비', '🌳 나무', '🦆 오리', '🚂 기차'], ['🐋', '고래', '⚽ 공', '🌊 바다', '🧢 모자'], ['🍌', '바나나', '🌊 바다', '🐰 토끼', '🥒 오이'], ['🦒', '기린', '🚂 기차', '🥛 우유', '🦋 나비'], ['🐰', '토끼', '🍅 토마토', '🍎 사과', '🐻 곰'], ['🧢', '모자', '🌈 무지개', '🦛 하마', '🐋 고래']].map(function (x) {
      return function () { return mk(x[0] + ' “' + x[1] + '”와(과) 첫소리가 같은 것은?', x[2], x.slice(3), { visual: '<div class="sq-pic">' + x[0] + '</div>' }); };
    }),
    honorific: [['밥', '진지', '밥밥', '반찬'], ['자다', '주무시다', '자다요', '잠자다'], ['있다', '계시다', '있다요', '있어'], ['먹다', '드시다', '먹다요', '먹어'], ['말', '말씀', '말말', '말이요'], ['나이', '연세', '나이요', '살']].map(function (x) {
      return function () { return mk('할머니께 쓰는 높임말! “' + x[0] + '”의 높임말은?', x[1], x.slice(2)); };
    }),
    proverb: [
      function () { return mk('“가는 말이 고와야 오는 말이 곱다”의 뜻은?', '내가 먼저 고운 말을 해야 해요', ['말은 예쁜 동물이에요', '말을 빨리 타야 해요']); },
      function () { return mk('“세 살 버릇 여든까지 간다”의 뜻은?', '어릴 때 습관이 오래가요', ['세 살에 여든 살이 돼요', '버릇은 금방 고쳐져요']); },
      function () { return mk('“티끌 모아 태산”의 뜻은?', '작은 것도 모으면 커져요', ['먼지는 더러워요', '산은 높아요']); },
      function () { return mk('“낮말은 새가 듣고 밤말은 쥐가 듣는다”의 뜻은?', '아무도 없는 곳에서도 말을 조심해요', ['새와 쥐는 귀가 커요', '밤에는 말을 하면 안 돼요']); }
    ],
    cause: [['비가 와서 ___', '우산을 썼어요', '해가 떴어요', '눈사람을 만들었어요'], ['밥을 못 먹어서 ___', '배가 고파요', '배가 불러요', '키가 컸어요'], ['넘어져서 ___', '무릎이 아파요', '선물을 받았어요', '노래를 불러요'], ['열심히 연습해서 ___', '줄넘기를 잘하게 됐어요', '줄넘기를 잊어버렸어요', '비가 왔어요']].map(function (x) {
      return function () { return mk('알맞게 이어 볼까요? “' + x[0] + '”', x[1], x.slice(2)); };
    }),
    riddle: [
      function () { return mk('길고 노랗고 껍질을 벗겨 먹는 과일은?', '🍌 바나나', ['🍎 사과', '🍇 포도']); },
      function () { return mk('다리가 넷인데 걷지 못하는 것은?', '🪑 의자', ['🐶 강아지', '🐱 고양이']); },
      function () { return mk('낮에 하늘에서 환하게 빛나는 것은?', '☀️ 해', ['🌙 달', '⭐ 별']); },
      function () { return mk('코가 아주 긴 동물은?', '🐘 코끼리', ['🦒 기린', '🐰 토끼']); },
      function () { return mk('물을 주면 자라고 예쁘게 피는 것은?', '🌷 꽃', ['🪨 돌', '🧸 곰 인형']); }
    ],
    order: [
      function () { return mk('순서가 맞는 것은?', '씨앗 심기 → 싹이 남 → 꽃이 핌', ['꽃이 핌 → 씨앗 심기 → 싹이 남', '싹이 남 → 꽃이 핌 → 씨앗 심기']); },
      function () { return mk('순서가 맞는 것은?', '🐛 애벌레 → 번데기 → 🦋 나비', ['🦋 나비 → 🐛 애벌레 → 번데기', '번데기 → 🦋 나비 → 🐛 애벌레']); },
      function () { return mk('아침에 할 일 순서로 맞는 것은?', '일어나기 → 세수하기 → 옷 입기', ['옷 입기 → 일어나기 → 세수하기', '세수하기 → 일어나기 → 옷 입기']); }
    ],
    feeling: [['🎁', '기뻐요', '슬퍼요', '화나요'], ['😢', '슬퍼요', '신나요', '배불러요'], ['😠', '화나요', '고마워요', '졸려요'], ['😨', '무서워요', '기뻐요', '시원해요'], ['🥳', '신나요', '속상해요', '무서워요']].map(function (x) {
      return function () { return mk('이 얼굴은 어떤 마음일까요?', x[1], x.slice(2), { visual: '<div class="sq-pic">' + x[0] + '</div>' }); };
    }),
    count: [['✏️', '자루', '마리', '권'], ['📚', '권', '장', '대'], ['🐱', '마리', '개', '송이'], ['🚗', '대', '마리', '켤레'], ['🌸', '송이', '대', '권']].map(function (x) {
      return function () { return mk('세는 말로 알맞은 것은? “' + x[0] + ' 한 ___”', x[1], x.slice(2), { visual: '<div class="sq-pic">' + x[0] + '</div>' }); };
    })
  };
  function langPool(stageId, title) {
    var map = [[/끝말/, 'endword'], [/반대말/, 'opposite'], [/흉내|의성어/, 'onomato'], [/첫소리/, 'firstsound'], [/높임말/, 'honorific'], [/속담/, 'proverb'], [/원인/, 'cause'], [/수수께끼/, 'riddle'], [/순서/, 'order'], [/느낌|마음/, 'feeling'], [/낱말|사전/, 'count']];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(title)) return LANG[map[i][1]];
    var keys = stageId === 'basic' ? ['endword', 'opposite', 'onomato', 'firstsound', 'riddle', 'feeling'] : ['endword', 'opposite', 'onomato', 'firstsound', 'riddle', 'feeling', 'cause', 'count', 'order'];
    if (stageId === 'master') keys.push('proverb', 'honorific');
    var pool = [];
    keys.forEach(function (k) { pool = pool.concat(LANG[k]); });
    return pool;
  }

  // ---- 문제 만들기 -----------------------------------------------------------
  var N = 5;
  function fromGens(gens, n) {
    var out = [], seen = {};
    for (var i = 0, tries = 0; out.length < n && tries < n * 12; tries++) {
      var g = gens[i % gens.length];
      var q = g[0](g[1]);
      var sig = q.q + '|' + q.opts.join(',');
      if (seen[sig] && tries < n * 8) continue;
      seen[sig] = 1; out.push(q); i++;
    }
    return out;
  }
  function fromFns(fns, n) {
    return shuffle(fns).slice(0, n).map(function (f) { return f(); });
  }

  function build(stageId, wi, sk, week, stage) {
    var title = (week[sk] && week[sk].title) || '';
    var m = MATH[stageId] && MATH[stageId][wi];
    if (sk === 'math' || sk === 'calc' || sk === 'adv' || sk === 'cmath') {
      var gens = (m && m[sk]) || (m && m.math) || [G('add', { max: 10 })];
      return fromGens(gens.map(function (g) { return [M[g[0]], g[1]]; }), N);
    }
    if (sk === 'hanja') return hanjaQs(stage, wi, N);
    if (sk === 'chilgyo') return fromFns(CHILGYO, 4);
    if (sk === 'brain') {
      var bg = brainGens(stageId, title);
      var list = bg.focus.length ? bg.focus.concat(bg.focus).concat(shuffle(bg.all).slice(0, 2)) : shuffle(bg.all);
      return shuffle(fromGens(list, N));
    }
    if (sk === 'lang') return fromFns(langPool(stageId, title), N);
    var akey = stageId + '_' + sk;
    if (AUTH[akey] && AUTH[akey][wi + 1]) return shuffle(authQs(AUTH[akey][wi + 1])).slice(0, N);
    if (sk === 'hangul' && HANGUL_GEN[stageId] && HANGUL_GEN[stageId][wi]) {
      var f = HANGUL_GEN[stageId][wi];
      return fromGens([[f, {}]], N);
    }
    return [];
  }

  window.SUSO_QUIZ = { build: build, _M: M, _B: B, AUTH: AUTH, MATH: MATH, HANJA: HANJA, esc: esc };
})();
