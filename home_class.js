// ============================================================================
// 🏠 수소비: 엄마표·아빠표 집수업
// 아소비의 단계(베이직 → 그로우 → 마스터 → 초등 1학년)와 과목 구성을 따라
// 집에서 할 수 있는 활동으로 새로 만든 48주 커리큘럼입니다.
// 데이터: home_class_data.js (window.HOME_CLASS_DATA), suso_extra_data.js (window.SUSO_EXTRA)
// 진도는 이 기기의 localStorage('homeclass_progress_v1')에 아이별로 저장합니다.
// ============================================================================
(function () {
  if (typeof window === 'undefined' || typeof EduApp === 'undefined') return;

  var STORE_KEY = 'homeclass_progress_v1';
  var CHILDREN = [
    { id: 'eunchan', name: '은찬이', icon: '👦', defaultStage: 'elem1' },
    { id: 'eunwoo', name: '은우', icon: '👶', defaultStage: 'basic' }
  ];

  // 과목 표시 순서와 이름 (단계마다 아소비 과목 이름에 맞춤)
  var SUBJECT_ORDER = ['hangul', 'kor', 'vocab', 'nonsul', 'hanja', 'math', 'calc', 'adv', 'cmath', 'chilgyo', 'brain', 'lang'];
  var SUBJECT_META = {
    hangul: { icon: '🔤', cls: 'blue', label: { basic: '베이직 한글', grow: '한글', master: '문해력' } },
    kor: { icon: '📖', cls: 'blue', label: '국어' },
    vocab: { icon: '🗂️', cls: 'sky', label: '어휘' },
    nonsul: { icon: '✍️', cls: 'violet', label: { master: '창의 논술', elem1: '문해력 논술' } },
    hanja: { icon: '🀄', cls: 'pink', label: '한자' },
    math: { icon: '🔢', cls: 'amber', label: { basic: '베이직 수학', grow: '수학', master: '사고력 수학', elem1: '수학' } },
    calc: { icon: '🧮', cls: 'orange', label: '연산' },
    adv: { icon: '🏔️', cls: 'red', label: '심화 수학' },
    cmath: { icon: '💡', cls: 'orange', label: '창의 수학' },
    chilgyo: { icon: '🧩', cls: 'green', label: { basic: '베이직 칠교', 'default': '칠교' } },
    brain: { icon: '🧠', cls: 'teal', label: '두뇌 톡톡' },
    lang: { icon: '🗣️', cls: 'indigo', label: '언어 톡톡' }
  };

  var STAGE_SUBJECTS = {
    basic: ['베이직 한글', '베이직 수학', '베이직 칠교', '특별: 언어 톡톡 · 두뇌 톡톡'],
    grow: ['한글', '한자', '수학', '칠교', '특별: 두뇌 톡톡 · 언어 톡톡'],
    master: ['기초·기본 문해력', '창의 논술', '한자', '사고력 수학', '창의 수학', '칠교', '특별: 두뇌 톡톡 · 언어 톡톡'],
    elem1: ['국어', '어휘', '문해력 논술', '한자', '수학', '연산', '심화 수학', '특별: 두뇌 톡톡']
  };

  var VIEWS = ['week', 'timetable', 'bank', 'calc', 'tangram'];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function subjectLabel(sk, stageId) {
    var l = SUBJECT_META[sk].label;
    if (typeof l === 'string') return l;
    return l[stageId] || l['default'] || '';
  }

  // ---- 데이터 합치기 (한 번만) --------------------------------------------
  var merged = false;
  function mergeData() {
    var data = window.HOME_CLASS_DATA;
    var ex = window.SUSO_EXTRA;
    if (merged || !data) return data;
    merged = true;
    if (!ex) return data;
    data.stages.forEach(function (s) {
      s.subjects = STAGE_SUBJECTS[s.id] || s.subjects;
      s.weeks.forEach(function (w, i) {
        if (ex.brain[s.id] && ex.brain[s.id][i]) w.brain = ex.brain[s.id][i];
        if (ex.lang[s.id] && ex.lang[s.id][i]) w.lang = ex.lang[s.id][i];
        if (s.id === 'master' && (i + 1) % 3 === 0) {
          var p = (i + 1) / 3 - 1;
          w.nonsul = ex.masterProjects.nonsul[p];
          w.cmath = ex.masterProjects.cmath[p];
          w.project = true;
        }
      });
    });
    var hasElem = data.stages.some(function (s) { return s.id === 'elem1'; });
    if (!hasElem && ex.elem1Weeks) {
      ex.elem1Weeks.forEach(function (w, i) { if (ex.brain.elem1[i]) w.brain = ex.brain.elem1[i]; });
      data.stages.push({
        id: 'elem1',
        name: '초등 1학년',
        emoji: '🎒',
        color: '#2563eb',
        age: '만 7세 · 1학년 1학기 교과 연계',
        goal: '학교 진도에 맞춰 국어·수학을 예습·복습하고, 어휘·연산·논술·심화 수학으로 실력을 탄탄하게 다져요.',
        subjects: STAGE_SUBJECTS.elem1,
        weeks: ex.elem1Weeks
      });
    }
    return data;
  }

  function loadState() {
    var st = null;
    try { st = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { st = null; }
    if (!st || typeof st !== 'object') st = {};
    st.child = st.child || null;
    st.stage = st.stage || {};
    st.week = st.week || {};
    st.days = st.days || {};
    st.checks = st.checks || {};
    st.quiz = st.quiz || {};
    st.view = VIEWS.indexOf(st.view) >= 0 ? st.view : 'week';
    st.bankSubject = st.bankSubject || 'all';
    st.calcType = st.calcType || '';
    st.calcCount = st.calcCount || 20;
    return st;
  }

  function saveState(st) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  function stageById(id) {
    var data = mergeData();
    if (!data) return null;
    for (var i = 0; i < data.stages.length; i++) if (data.stages[i].id === id) return data.stages[i];
    return data.stages[0];
  }

  function key(child, stage, week) { return child + '|' + stage + '|' + week; }

  EduApp.prototype.hcState = function () {
    if (!this._hcState) {
      this._hcState = loadState();
      if (!this._hcState.child) {
        this._hcState.child = (this.currentProfile === 'eunwoo') ? 'eunwoo' : 'eunchan';
      }
    }
    return this._hcState;
  };

  EduApp.prototype.hcCurrent = function () {
    var st = this.hcState();
    var child = st.child;
    var childMeta = CHILDREN.filter(function (c) { return c.id === child; })[0] || CHILDREN[0];
    var stage = stageById(st.stage[child] || childMeta.defaultStage);
    var wk = st.week[child + '|' + stage.id] || 0;
    if (wk < 0 || wk >= stage.weeks.length) wk = 0;
    return { st: st, child: child, childMeta: childMeta, stage: stage, week: wk };
  };

  // 이번 주에 아이 미션이 있는 과목들
  function missionKeys(week) {
    return SUBJECT_ORDER.filter(function (sk) { return !!week[sk]; });
  }
  EduApp.prototype.hcMissionStatus = function (child, stageId, w) {
    var stage = stageById(stageId);
    var week = stage && stage.weeks[w];
    if (!week) return { keys: [], done: 0, total: 0 };
    var q = this.hcState().quiz[key(child, stageId, w)] || {};
    var keys = missionKeys(week);
    var done = keys.filter(function (sk) { return q[sk] > 0; }).length;
    return { keys: keys, done: done, total: keys.length, stars: q };
  };

  // 주차 완료: 월~목 4일 체크를 다 했거나, 이번 주 아이 미션을 모두 풀었을 때
  EduApp.prototype.hcWeekDone = function (child, stageId, w) {
    var d = this.hcState().days[key(child, stageId, w)] || [];
    if (d.filter(Boolean).length >= 4) return true;
    var ms = this.hcMissionStatus(child, stageId, w);
    return ms.total > 0 && ms.done >= ms.total;
  };

  // ---- 공통 머리 (아이·단계 선택) ------------------------------------------
  function controlsHtml(self, cur) {
    var data = mergeData();
    var h = '<div class="hc-controls">';
    h += '<div class="hc-ctrl-group"><span class="hc-ctrl-label">👧 누구 수업?</span>';
    CHILDREN.forEach(function (c) {
      h += '<button type="button" class="hc-pill' + (c.id === cur.child ? ' active' : '') + '" onclick="app.hcSelectChild(\'' + c.id + '\')">' + c.icon + ' ' + esc(c.name) + '</button>';
    });
    h += '</div><div class="hc-ctrl-group"><span class="hc-ctrl-label">📚 단계</span>';
    data.stages.forEach(function (s) {
      h += '<button type="button" class="hc-pill stage' + (s.id === cur.stage.id ? ' active' : '') + '" style="--hc-c:' + s.color + '" onclick="app.hcSelectStage(\'' + s.id + '\')">' + s.emoji + ' ' + esc(s.name) + '</button>';
    });
    h += '</div></div>';
    return h;
  }

  function stageBoxHtml(self, cur) {
    var stage = cur.stage;
    var doneWeeks = 0;
    stage.weeks.forEach(function (_, i) { if (self.hcWeekDone(cur.child, stage.id, i)) doneWeeks++; });
    var pct = Math.round((doneWeeks / stage.weeks.length) * 100);
    var h = '<div class="hc-stage-box" style="--hc-c:' + stage.color + '">';
    h += '<div class="hc-stage-head"><div><div class="hc-stage-name">' + stage.emoji + ' ' + esc(stage.name) + ' 과정 <small>' + esc(stage.age) + '</small></div>';
    h += '<p class="hc-stage-goal">' + esc(stage.goal) + '</p>';
    h += '<div class="hc-subj-chips">' + stage.subjects.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div></div>';
    h += '<div class="hc-progress"><div class="hc-progress-num">' + doneWeeks + ' / ' + stage.weeks.length + '주</div><div class="hc-progress-track"><div class="hc-progress-fill" style="width:' + pct + '%"></div></div><small>' + esc(cur.childMeta.name) + ' 진도 ' + pct + '%</small></div>';
    h += '</div>';
    h += '<div class="hc-weeks">';
    stage.weeks.forEach(function (wk, i) {
      var done = self.hcWeekDone(cur.child, stage.id, i);
      h += '<button type="button" class="hc-week-chip' + (i === cur.week ? ' active' : '') + (done ? ' done' : '') + '" onclick="app.hcSelectWeek(' + i + ')" title="' + esc(wk.theme) + '">' + (done ? '✅' : (i + 1) + '주') + (wk.project ? '<i>★</i>' : '') + '</button>';
    });
    h += '</div></div>';
    return h;
  }

  // ---- 1. 주간 수업 ---------------------------------------------------------
  function weekViewHtml(self, cur) {
    var data = mergeData();
    var stage = cur.stage, w = cur.week;
    var week = stage.weeks[w];
    var k = key(cur.child, stage.id, w);
    var days = cur.st.days[k] || [];
    var checks = cur.st.checks[k] || [];
    var h = '';

    h += '<div class="hc-routine"><div class="hc-routine-title">⏰ 하루 1시간 · 주 4일(월~목) 기본 루틴 <small>과목 배치는 “주간 시간표”에서 볼 수 있어요</small></div><div class="hc-routine-row">';
    data.routine.forEach(function (r) {
      h += '<div class="hc-routine-item"><span class="hc-r-icon">' + r.icon + '</span><strong>' + esc(r.name) + '</strong><span class="hc-r-min">' + r.min + '분</span><small>' + esc(r.desc) + '</small></div>';
    });
    h += '</div></div>';

    h += stageBoxHtml(self, cur);

    h += '<div class="hc-week-detail" id="hcPrintArea">';
    h += '<div class="hc-week-head"><div><div class="hc-week-label">' + esc(cur.childMeta.name) + ' · ' + esc(stage.name) + ' ' + (w + 1) + '주차' + (week.project ? ' <span class="hc-project-badge">★ 프로젝트 주</span>' : '') + '</div><h3>' + esc(week.theme) + '</h3></div>';
    h += '<div class="hc-week-actions">';
    h += '<button type="button" class="hc-btn" onclick="app.hcSelectWeek(' + (w - 1) + ')"' + (w === 0 ? ' disabled' : '') + '>◀ 이전 주</button>';
    h += '<button type="button" class="hc-btn" onclick="app.hcPrintWeek()">🖨️ 수업지 인쇄</button>';
    h += '<button type="button" class="hc-btn primary" onclick="app.hcSelectWeek(' + (w + 1) + ')"' + (w === stage.weeks.length - 1 ? ' disabled' : '') + '>다음 주 ▶</button>';
    h += '</div></div>';

    var ms = self.hcMissionStatus(cur.child, stage.id, w);
    if (ms.total && window.SUSO_QUIZ) {
      var next = ms.keys.filter(function (sk) { return !(ms.stars[sk] > 0); })[0];
      h += '<div class="hc-mission-bar"><div><b>🎯 ' + esc(cur.childMeta.name) + '의 이번 주 미션</b><span>과목마다 화면에서 직접 풀어요. 다 풀면 이번 주가 완료돼요.</span></div>';
      h += '<div class="hc-mission-dots">' + ms.keys.map(function (sk) { var s = ms.stars[sk] || 0; return '<span class="' + (s ? 'on' : '') + '" title="' + esc(subjectLabel(sk, stage.id)) + '">' + SUBJECT_META[sk].icon + '</span>'; }).join('') + '</div>';
      h += '<div class="hc-mission-count">' + ms.done + ' / ' + ms.total + '</div>';
      h += next ? '<button type="button" class="hc-btn primary" onclick="app.hcQuizStart(\'' + next + '\')">' + (ms.done ? '▶ 이어서 풀기' : '▶ 미션 시작') + '</button>' : '<span class="hc-mission-done">🎉 이번 주 미션 완료!</span>';
      h += '</div>';
    }
    h += '<div class="hc-days">';
    data.dayPlan.forEach(function (d, i) {
      var on = !!days[i];
      h += '<label class="hc-day' + (on ? ' on' : '') + '"><input type="checkbox" ' + (on ? 'checked ' : '') + 'onchange="app.hcToggleDay(' + i + ', this.checked)"><span class="hc-day-name">' + d.day + '</span><span class="hc-day-label">' + esc(d.label) + '</span><small>' + esc(d.tip) + '</small></label>';
    });
    h += '</div>';

    h += '<div class="hc-subjects">';
    SUBJECT_ORDER.forEach(function (sk) {
      var act = week[sk];
      if (!act) return;
      var meta = SUBJECT_META[sk];
      h += '<div class="hc-subject hc-c-' + meta.cls + '">';
      h += '<div class="hc-subject-tag">' + meta.icon + ' ' + esc(subjectLabel(sk, stage.id)) + '</div>';
      h += '<h4>' + esc(act.title) + '</h4>';
      if (window.SUSO_QUIZ) {
        var sv = (ms.stars && ms.stars[sk]) || 0;
        h += '<button type="button" class="hc-quiz-btn' + (sv ? ' done' : '') + '" onclick="app.hcQuizStart(\'' + sk + '\')">' + (sv ? '✅ 미션 완료 ' + '⭐'.repeat(sv) + ' · 다시 풀기' : '🎯 아이 미션 풀기') + '</button>';
      }
      h += '<div class="hc-prep"><b>준비물</b> ' + esc(act.prep) + '</div>';
      h += '<ol class="hc-steps">' + act.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
      if (sk === 'calc') {
        h += '<button type="button" class="hc-mini-btn" onclick="app.hcSetView(\'calc\')">🧮 연산 연습지 만들기</button>';
      }
      h += '<div class="hc-talk"><span>💬 이렇게 말해 주세요</span><p>' + esc(act.talk) + '</p>';
      h += '<button type="button" class="hc-talk-btn" onclick="app.hcSpeak(\'' + sk + '\')" aria-label="말하기 예시 듣기">🔊 듣기</button></div>';
      h += '</div>';
    });
    h += '</div>';

    h += '<div class="hc-checks"><div class="hc-checks-title">✔️ 이번 주 확인 목록 (목요일에 체크)</div>';
    week.check.forEach(function (c, i) {
      var on = !!checks[i];
      h += '<label class="hc-check' + (on ? ' on' : '') + '"><input type="checkbox" ' + (on ? 'checked ' : '') + 'onchange="app.hcToggleCheck(' + i + ', this.checked)"> ' + esc(c) + '</label>';
    });
    h += '<p class="hc-checks-tip">하루 1시간에 다 못 해도 괜찮아요. “주간 시간표”대로 요일마다 골라 하고, 남은 활동은 “놀이 은행”에서 바꿔 해도 돼요.</p></div>';
    h += '</div>';
    return h;
  }

  // ---- 2. 주간 시간표 -------------------------------------------------------
  function timetableHtml(self, cur) {
    var ex = window.SUSO_EXTRA;
    var tt = ex && ex.timetable[cur.stage.id];
    var h = '<div class="hc-panel" style="--hc-c:' + cur.stage.color + '">';
    h += '<div class="hc-panel-title">🗓️ ' + esc(cur.stage.name) + ' 주간 시간표 <small>하루 1시간 · 숫자는 분</small></div>';
    if (!tt) return h + '<p class="hc-empty">시간표가 없어요.</p></div>';
    h += '<p class="hc-panel-note">' + esc(tt.note) + '</p>';
    h += '<div class="hc-tt-grid">';
    ['월', '화', '수', '목'].forEach(function (d) {
      h += '<div class="hc-tt-day"><div class="hc-tt-head">' + d + '요일</div>';
      tt.days[d].forEach(function (slot) {
        var m = slot.match(/^(.*?)\s(\d+)$/);
        var name = m ? m[1] : slot, min = m ? m[2] : '';
        h += '<div class="hc-tt-slot"><span>' + esc(name) + '</span>' + (min ? '<b>' + min + '분</b>' : '') + '</div>';
      });
      h += '</div>';
    });
    h += '</div>';
    h += '<div class="hc-tt-tips"><b>💡 운영 팁</b><ul>';
    h += '<li>금요일은 쉬거나, 한 주 동안 만든 작품을 가족에게 발표하는 날로 써요.</li>';
    h += '<li>아이가 지친 날은 15분 과목 하나를 “놀이 은행” 놀이로 바꿔도 돼요.</li>';
    h += '<li>은찬이·은우를 같이 할 때는 칠교·두뇌 톡톡·언어 톡톡처럼 함께할 수 있는 과목을 같은 시간에 배치하세요.</li>';
    h += '</ul></div></div>';
    return h;
  }

  // ---- 3. 놀이 은행 ---------------------------------------------------------
  function bankHtml(self, cur) {
    var ex = window.SUSO_EXTRA;
    var bank = ex && ex.bank;
    if (!bank) return '<p class="hc-empty">놀이 은행을 불러오지 못했어요.</p>';
    var sel = cur.st.bankSubject;
    var stageId = cur.stage.id;
    var h = '<div class="hc-panel" style="--hc-c:' + cur.stage.color + '">';
    h += '<div class="hc-panel-title">🎲 놀이 은행 <small>' + esc(cur.stage.name) + ' 단계에 맞는 놀이만 보여요 · 아무 날이나 바꿔 해요</small></div>';
    h += '<div class="hc-bank-filter"><button type="button" class="hc-pill' + (sel === 'all' ? ' active' : '') + '" onclick="app.hcBankSubject(\'all\')">전체</button>';
    Object.keys(bank).forEach(function (k) {
      h += '<button type="button" class="hc-pill' + (sel === k ? ' active' : '') + '" onclick="app.hcBankSubject(\'' + k + '\')">' + bank[k].icon + ' ' + esc(bank[k].label) + '</button>';
    });
    h += '</div>';
    h += '<div class="hc-bank-pick"><button type="button" class="hc-btn primary" onclick="app.hcBankRandom()">🎲 오늘의 놀이 뽑기</button><div id="hcBankPicked" class="hc-bank-picked"></div></div>';
    h += '<div class="hc-bank-grid">';
    var count = 0;
    Object.keys(bank).forEach(function (k) {
      if (sel !== 'all' && sel !== k) return;
      bank[k].items.forEach(function (it) {
        if (it.lv.indexOf(stageId) < 0) return;
        count++;
        h += '<div class="hc-bank-card"><div class="hc-bank-tag">' + bank[k].icon + ' ' + esc(bank[k].label) + '</div><h4>' + esc(it.title) + '</h4><div class="hc-prep"><b>준비물</b> ' + esc(it.prep) + '</div><p>' + esc(it.how) + '</p></div>';
      });
    });
    h += '</div>';
    if (!count) h += '<p class="hc-empty">이 단계에 맞는 놀이가 없어요. 다른 과목을 골라 보세요.</p>';
    h += '</div>';
    return h;
  }

  function bankPool(self) {
    var cur = self.hcCurrent();
    var bank = window.SUSO_EXTRA.bank;
    var pool = [];
    Object.keys(bank).forEach(function (k) {
      if (cur.st.bankSubject !== 'all' && cur.st.bankSubject !== k) return;
      bank[k].items.forEach(function (it) {
        if (it.lv.indexOf(cur.stage.id) >= 0) pool.push({ subj: bank[k], it: it });
      });
    });
    return pool;
  }

  // ---- 4. 연산 연습지 -------------------------------------------------------
  var CALC_TYPES = [
    { id: 'gather10', label: '10까지 모으기·가르기', stages: ['basic', 'grow'] },
    { id: 'add10', label: '10까지 덧셈', stages: ['grow', 'master', 'elem1'] },
    { id: 'sub10', label: '10까지 뺄셈', stages: ['grow', 'master', 'elem1'] },
    { id: 'make10', label: '10 만들기 (□ 넣기)', stages: ['grow', 'master', 'elem1'] },
    { id: 'mix10', label: '10까지 덧셈·뺄셈 섞기', stages: ['master', 'elem1'] },
    { id: 'add20c', label: '20까지 덧셈 (받아올림)', stages: ['master', 'elem1'] },
    { id: 'sub20b', label: '20까지 뺄셈 (받아내림)', stages: ['master', 'elem1'] },
    { id: 'mix20', label: '20까지 섞기', stages: ['master', 'elem1'] },
    { id: 'tens', label: '몇십 덧셈·뺄셈', stages: ['master', 'elem1'] },
    { id: 'cmp2', label: '두 자리 수 비교 (> <)', stages: ['master', 'elem1'] },
    { id: 'add2', label: '두 자리 덧셈 (받아올림 없음)', stages: ['master', 'elem1'] },
    { id: 'sub2', label: '두 자리 뺄셈 (받아내림 없음)', stages: ['master', 'elem1'] }
  ];

  function rnd(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

  function makeProblem(type) {
    var a, b, c;
    switch (type) {
      case 'gather10':
        if (Math.random() < 0.5) { a = rnd(1, 8); b = rnd(1, 10 - a); return { q: a + '과(와) ' + b + '을(를) 모으면 □', ans: String(a + b) }; }
        c = rnd(3, 10); a = rnd(1, c - 1); return { q: c + '은(는) ' + a + '과(와) □', ans: String(c - a) };
      case 'add10': a = rnd(1, 9); b = rnd(1, 10 - a); return { q: a + ' + ' + b + ' = □', ans: String(a + b) };
      case 'sub10': a = rnd(2, 10); b = rnd(1, a - 1); return { q: a + ' − ' + b + ' = □', ans: String(a - b) };
      case 'make10': a = rnd(1, 9); return Math.random() < 0.5 ? { q: a + ' + □ = 10', ans: String(10 - a) } : { q: '□ + ' + a + ' = 10', ans: String(10 - a) };
      case 'mix10': return makeProblem(Math.random() < 0.5 ? 'add10' : 'sub10');
      case 'add20c': a = rnd(2, 9); b = rnd(11 - a, 9); return { q: a + ' + ' + b + ' = □', ans: String(a + b) };
      case 'sub20b': b = rnd(2, 9); a = rnd(11, 9 + b); if (a % 10 >= b) a = 10 + rnd(0, b - 1); return { q: a + ' − ' + b + ' = □', ans: String(a - b) };
      case 'mix20': return makeProblem(Math.random() < 0.5 ? 'add20c' : 'sub20b');
      case 'tens':
        if (Math.random() < 0.5) { a = rnd(1, 8); b = rnd(1, 9 - a); return { q: (a * 10) + ' + ' + (b * 10) + ' = □', ans: String((a + b) * 10) }; }
        a = rnd(2, 9); b = rnd(1, a - 1); return { q: (a * 10) + ' − ' + (b * 10) + ' = □', ans: String((a - b) * 10) };
      case 'cmp2':
        a = rnd(10, 99); do { b = rnd(10, 99); } while (b === a);
        return { q: a + ' ○ ' + b, ans: a > b ? '>' : '<' };
      case 'add2':
        a = rnd(1, 8) * 10 + rnd(0, 8); b = rnd(1, 9 - Math.floor(a / 10)) * 10 + rnd(0, 9 - (a % 10));
        return { q: a + ' + ' + b + ' = □', ans: String(a + b) };
      case 'sub2':
        a = rnd(2, 9) * 10 + rnd(1, 9); b = rnd(1, Math.floor(a / 10) - 1) * 10 + rnd(0, a % 10);
        return { q: a + ' − ' + b + ' = □', ans: String(a - b) };
    }
    return { q: '1 + 1 = □', ans: '2' };
  }

  function defaultCalcType(stageId) {
    for (var i = 0; i < CALC_TYPES.length; i++) if (CALC_TYPES[i].stages.indexOf(stageId) >= 0) return CALC_TYPES[i].id;
    return 'add10';
  }

  function calcHtml(self, cur) {
    var st = cur.st;
    var types = CALC_TYPES.filter(function (t) { return t.stages.indexOf(cur.stage.id) >= 0; });
    if (!types.some(function (t) { return t.id === st.calcType; })) st.calcType = defaultCalcType(cur.stage.id);
    if (!self._hcCalcSheet || self._hcCalcSheet.type !== st.calcType || self._hcCalcSheet.items.length !== st.calcCount) {
      self.hcMakeCalc(false);
    }
    var sheet = self._hcCalcSheet;
    var typeLabel = (CALC_TYPES.filter(function (t) { return t.id === st.calcType; })[0] || {}).label || '';
    var h = '<div class="hc-panel" style="--hc-c:' + cur.stage.color + '">';
    h += '<div class="hc-panel-title">🧮 연산 연습지 <small>누를 때마다 새 문제가 만들어져요 · 인쇄해서 써도 돼요</small></div>';
    h += '<div class="hc-calc-ctrl"><label>문제 종류 <select onchange="app.hcCalcType(this.value)">';
    types.forEach(function (t) { h += '<option value="' + t.id + '"' + (t.id === st.calcType ? ' selected' : '') + '>' + esc(t.label) + '</option>'; });
    h += '</select></label><label>문항 수 <select onchange="app.hcCalcCount(this.value)">';
    [10, 20, 30].forEach(function (n) { h += '<option value="' + n + '"' + (n === st.calcCount ? ' selected' : '') + '>' + n + '문제</option>'; });
    h += '</select></label>';
    h += '<button type="button" class="hc-btn primary" onclick="app.hcMakeCalc(true)">🔄 새 문제</button>';
    h += '<button type="button" class="hc-btn" onclick="app.hcToggleCalcAnswers()">' + (sheet.showAns ? '🙈 정답 숨기기' : '👀 정답 보기') + '</button>';
    h += '<button type="button" class="hc-btn" onclick="app.hcPrintCalc()">🖨️ 인쇄</button></div>';
    h += '<div class="hc-calc-sheet" id="hcCalcSheet"><div class="hc-calc-sheet-head"><b>' + esc(cur.childMeta.name) + ' 연산 연습 · ' + esc(typeLabel) + '</b><span>날짜: ______ &nbsp; 맞은 개수: ____ / ' + sheet.items.length + '</span></div><ol class="hc-calc-list">';
    sheet.items.forEach(function (p) {
      h += '<li><span class="hc-calc-q">' + esc(p.q) + '</span>' + (sheet.showAns ? '<span class="hc-calc-a">' + esc(p.ans) + '</span>' : '') + '</li>';
    });
    h += '</ol></div>';
    h += '<p class="hc-panel-note">💡 처음에는 바둑돌이나 손가락을 써도 괜찮아요. 매일 같은 종류를 10문제씩, 걸린 시간을 적어 두면 실력이 느는 게 보여요.</p>';
    h += '</div>';
    return h;
  }

  // ---- 그리기 ---------------------------------------------------------------
  EduApp.prototype.renderHomeClass = function () {
    var root = document.getElementById('homeClassRoot');
    var data = mergeData();
    if (!root) return;
    if (!data) {
      root.innerHTML = '<p class="hc-empty">수업 자료를 불러오지 못했어요. 새로고침해 주세요.</p>';
      return;
    }
    var cur = this.hcCurrent();
    var view = cur.st.view;

    document.querySelectorAll('.hc-subnav-btn').forEach(function (b) {
      var on = b.getAttribute('data-hcview') === view;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var tan = document.getElementById('hcTangramBox');
    if (tan) tan.style.display = view === 'tangram' ? '' : 'none';

    var h = '';
    if (view !== 'tangram') h += controlsHtml(this, cur);
    if (view === 'week') h += weekViewHtml(this, cur);
    else if (view === 'timetable') h += timetableHtml(this, cur);
    else if (view === 'bank') h += bankHtml(this, cur);
    else if (view === 'calc') h += calcHtml(this, cur);
    root.innerHTML = h;
  };

  // ---- 조작 -----------------------------------------------------------------
  EduApp.prototype.hcSetView = function (v) {
    if (VIEWS.indexOf(v) < 0) return;
    var st = this.hcState();
    st.view = v;
    saveState(st);
    if (this.playPop) this.playPop();
    this.renderHomeClass();
  };

  EduApp.prototype.hcSelectChild = function (id) {
    var st = this.hcState();
    st.child = id;
    saveState(st);
    this._hcCalcSheet = null;
    if (this.playPop) this.playPop();
    this.renderHomeClass();
  };

  EduApp.prototype.hcSelectStage = function (id) {
    var st = this.hcState();
    st.stage[st.child] = id;
    saveState(st);
    this._hcCalcSheet = null;
    if (this.playPop) this.playPop();
    this.renderHomeClass();
  };

  EduApp.prototype.hcSelectWeek = function (i) {
    var cur = this.hcCurrent();
    if (i < 0 || i >= cur.stage.weeks.length) return;
    cur.st.week[cur.child + '|' + cur.stage.id] = i;
    saveState(cur.st);
    if (this.playPop) this.playPop();
    this.renderHomeClass();
    var box = document.getElementById('hcPrintArea');
    if (box && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  EduApp.prototype.hcToggleDay = function (i, on) {
    var cur = this.hcCurrent();
    var k = key(cur.child, cur.stage.id, cur.week);
    var days = cur.st.days[k] || [false, false, false, false];
    var wasDone = days.filter(Boolean).length >= 4;
    days[i] = !!on;
    cur.st.days[k] = days;
    saveState(cur.st);

    var day = window.HOME_CLASS_DATA.dayPlan[i];
    var week = cur.stage.weeks[cur.week];
    if (on) {
      this.hcLog(cur.child, '🏠', '수소비 ' + cur.stage.name + ' ' + (cur.week + 1) + '주차 ' + day.day + '요일', week.theme + ' · ' + day.label);
    }
    var nowDone = days.filter(Boolean).length >= 4;
    if (nowDone && !wasDone) {
      if (this.showToast) this.showToast('🎉 ' + cur.childMeta.name + ' ' + (cur.week + 1) + '주차 수소비 완료! 칭찬 도장을 보내 주세요.', 3200);
      if (this.playFanfare) { try { this.playFanfare(); } catch (e) {} }
    } else if (on && this.showToast) {
      this.showToast('✅ ' + day.day + '요일 수업 완료!');
    }
    this.renderHomeClass();
  };

  EduApp.prototype.hcToggleCheck = function (i, on) {
    var cur = this.hcCurrent();
    var k = key(cur.child, cur.stage.id, cur.week);
    var checks = cur.st.checks[k] || [];
    checks[i] = !!on;
    cur.st.checks[k] = checks;
    saveState(cur.st);
    this.renderHomeClass();
  };

  EduApp.prototype.hcSpeak = function (sk) {
    var cur = this.hcCurrent();
    var act = cur.stage.weeks[cur.week][sk];
    if (!act || !this.speak) return;
    this.speak(act.talk.replace(/[“”"]/g, ''), 'ko-KR');
  };

  EduApp.prototype.hcBankSubject = function (k) {
    var st = this.hcState();
    st.bankSubject = k;
    saveState(st);
    if (this.playPop) this.playPop();
    this.renderHomeClass();
  };

  EduApp.prototype.hcBankRandom = function () {
    var pool = bankPool(this);
    var box = document.getElementById('hcBankPicked');
    if (!box) return;
    if (!pool.length) { box.textContent = '고를 수 있는 놀이가 없어요.'; return; }
    var p = pool[Math.floor(Math.random() * pool.length)];
    box.innerHTML = '<b>' + p.subj.icon + ' ' + esc(p.it.title) + '</b> — ' + esc(p.it.how) + ' <small>(준비물: ' + esc(p.it.prep) + ')</small>';
    if (this.playPop) this.playPop();
  };

  EduApp.prototype.hcCalcType = function (t) {
    var st = this.hcState();
    st.calcType = t;
    saveState(st);
    this.hcMakeCalc(true);
  };

  EduApp.prototype.hcCalcCount = function (n) {
    var st = this.hcState();
    st.calcCount = parseInt(n, 10) || 20;
    saveState(st);
    this.hcMakeCalc(true);
  };

  EduApp.prototype.hcMakeCalc = function (rerender) {
    var st = this.hcState();
    var items = [];
    for (var i = 0; i < st.calcCount; i++) items.push(makeProblem(st.calcType));
    this._hcCalcSheet = { type: st.calcType, items: items, showAns: false };
    if (rerender) this.renderHomeClass();
  };

  EduApp.prototype.hcToggleCalcAnswers = function () {
    if (!this._hcCalcSheet) return;
    this._hcCalcSheet.showAns = !this._hcCalcSheet.showAns;
    this.renderHomeClass();
  };

  function printWithClass(cls) {
    document.body.classList.add(cls);
    var done = function () {
      document.body.classList.remove(cls);
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
    // print()가 대화상자를 닫은 뒤 돌아오지 않는 브라우저를 위한 안전장치
    setTimeout(done, 1500);
  }

  EduApp.prototype.hcPrintWeek = function () { printWithClass('hc-printing'); };
  EduApp.prototype.hcPrintCalc = function () { printWithClass('hc-printing-calc'); };
  EduApp.prototype.hcPrintTangram = function () { printWithClass('hc-printing-tangram'); };

  // 활동 타임라인 기록: 선택한 아이 이름으로 남깁니다 (부모 프로필에서 체크해도 기록됨)
  EduApp.prototype.hcLog = function (childId, icon, title, detail) {
    var payload = {
      childId: childId,
      childName: childId === 'eunchan' ? '정은찬' : '정은우',
      type: 'homeclass',
      icon: icon,
      title: title,
      detail: detail,
      category: 'homeclass',
      timeSpentSec: 3600,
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

  // ---- 아이 미션 플레이어 ---------------------------------------------------
  function quizModal() {
    var m = document.getElementById('hcQuizModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'hcQuizModal';
      m.className = 'sq-modal';
      m.setAttribute('role', 'dialog');
      m.setAttribute('aria-modal', 'true');
      document.body.appendChild(m);
    }
    return m;
  }
  function optHtml(o) { return o.charAt(0) === '<' ? o : esc(o); }

  EduApp.prototype.hcQuizStart = function (sk) {
    if (!window.SUSO_QUIZ) return;
    var cur = this.hcCurrent();
    var week = cur.stage.weeks[cur.week];
    if (!week || !week[sk]) return;
    var qs = window.SUSO_QUIZ.build(cur.stage.id, cur.week, sk, week, cur.stage);
    if (!qs || !qs.length) { if (this.showToast) this.showToast('이 과목은 미션을 준비 중이에요.'); return; }
    this._hcQuiz = { sk: sk, qs: qs, i: 0, miss: 0, locked: false, child: cur.child, stageId: cur.stage.id, week: cur.week };
    document.body.classList.add('sq-open');
    if (this.playPop) this.playPop();
    this.hcQuizRender();
  };

  EduApp.prototype.hcQuizRender = function () {
    var z = this._hcQuiz;
    if (!z) return;
    var m = quizModal();
    var stage = stageById(z.stageId);
    var meta = SUBJECT_META[z.sk];
    var q = z.qs[z.i];
    var self = this;
    var h = '<div class="sq-card">';
    h += '<div class="sq-top"><span class="sq-tag hc-c-' + meta.cls + '">' + meta.icon + ' ' + esc(subjectLabel(z.sk, stage.id)) + '</span><span class="sq-num">' + (z.i + 1) + ' / ' + z.qs.length + '</span><button type="button" class="sq-close" onclick="app.hcQuizClose()" aria-label="닫기">✕</button></div>';
    h += '<div class="sq-progress"><i style="width:' + Math.round(z.i / z.qs.length * 100) + '%"></i></div>';
    if (q.memo && !z.memoDone) {
      h += '<div class="sq-memo"><p>👀 잘 보고 기억해요!</p><div class="sq-row">' + q.memo.map(function (e) { return '<span>' + e + '</span>'; }).join('') + '</div>';
      h += '<button type="button" class="hc-btn primary" onclick="app.hcQuizMemoDone()">다 기억했어요 ▶</button></div></div>';
      m.innerHTML = h;
      clearTimeout(z.memoTimer);
      z.memoTimer = setTimeout(function () { if (self._hcQuiz === z && !z.memoDone) self.hcQuizMemoDone(); }, 2500 + q.memo.length * 700);
      if (this.speak) this.speak('잘 보고 기억해요!', 'ko-KR');
      return;
    }
    if (q.passage) h += '<div class="sq-passage">' + esc(q.passage) + '</div>';
    h += '<div class="sq-q"><span>' + esc(q.q) + '</span><button type="button" class="sq-say" onclick="app.hcQuizSay()" aria-label="문제 듣기">🔊</button></div>';
    if (q.visual) h += '<div class="sq-visual">' + q.visual + '</div>';
    var short = q.big || q.opts.every(function (o) { return o.charAt(0) !== '<' && o.length <= 3; });
    h += '<div class="sq-opts' + (short ? ' big' : '') + (q.opts.length === 2 ? ' two' : q.opts.length === 4 ? ' four' : '') + '">';
    q.opts.forEach(function (o, i) {
      h += '<button type="button" class="sq-opt" data-i="' + i + '" onclick="app.hcQuizAnswer(' + i + ', this)">' + optHtml(o) + '</button>';
    });
    h += '</div></div>';
    m.innerHTML = h;
    z.locked = false;
    this.hcQuizSay();
  };

  EduApp.prototype.hcQuizMemoDone = function () {
    var z = this._hcQuiz;
    if (!z) return;
    clearTimeout(z.memoTimer);
    z.memoDone = true;
    this.hcQuizRender();
  };

  EduApp.prototype.hcQuizSay = function () {
    var z = this._hcQuiz;
    if (!z || !this.speak) return;
    var q = z.qs[z.i];
    try { this.speak(String(q.say || q.q).replace(/[“”"「」→↔○□?_]/g, ' '), 'ko-KR'); } catch (e) {}
  };

  EduApp.prototype.hcQuizAnswer = function (i, btn) {
    var z = this._hcQuiz;
    if (!z || z.locked) return;
    var q = z.qs[z.i];
    var self = this;
    if (i === q.ans) {
      z.locked = true;
      if (btn) btn.classList.add('ok');
      if (this.playPop) this.playPop();
      setTimeout(function () {
        if (self._hcQuiz !== z) return;
        z.i++;
        z.memoDone = false;
        if (z.i >= z.qs.length) self.hcQuizFinish();
        else self.hcQuizRender();
      }, 650);
    } else {
      z.miss++;
      if (btn) { btn.classList.add('bad'); btn.disabled = true; }
      if (this.playBeep) { try { this.playBeep(220, 'square', 0.15, 0.05); } catch (e) {} }
      if (this.speak) this.speak('다시 한번 생각해 볼까?', 'ko-KR');
    }
  };

  EduApp.prototype.hcQuizFinish = function () {
    var z = this._hcQuiz;
    var st = this.hcState();
    var k = key(z.child, z.stageId, z.week);
    var stage = stageById(z.stageId);
    var wasDone = this.hcWeekDone(z.child, z.stageId, z.week);
    var stars = z.miss === 0 ? 3 : (z.miss <= 2 ? 2 : 1);
    st.quiz[k] = st.quiz[k] || {};
    st.quiz[k][z.sk] = Math.max(st.quiz[k][z.sk] || 0, stars);
    saveState(st);
    var label = subjectLabel(z.sk, stage.id);
    var childName = z.child === 'eunwoo' ? '은우' : '은찬이';
    this.hcLog(z.child, '🎯', '수소비 ' + stage.name + ' ' + (z.week + 1) + '주차 ' + label + ' 미션', stage.weeks[z.week].theme + ' · ⭐' + stars + ' (틀림 ' + z.miss + '번)');
    var ms = this.hcMissionStatus(z.child, z.stageId, z.week);
    var next = ms.keys.filter(function (sk) { return !(ms.stars[sk] > 0); })[0];
    var nowDone = this.hcWeekDone(z.child, z.stageId, z.week);
    var h = '<div class="sq-card sq-end">';
    h += '<div class="sq-top"><span></span><span></span><button type="button" class="sq-close" onclick="app.hcQuizClose()" aria-label="닫기">✕</button></div>';
    h += '<div class="sq-end-emoji">' + (stars === 3 ? '🏆' : stars === 2 ? '🎉' : '👍') + '</div>';
    h += '<div class="sq-stars">' + '⭐'.repeat(stars) + '<span>' + '☆'.repeat(3 - stars) + '</span></div>';
    h += '<h3>' + esc(label) + ' 미션 완료!</h3>';
    h += '<p>' + z.qs.length + '문제 중 한 번에 맞힌 문제가 많아요. 틀린 횟수: ' + z.miss + '번</p>';
    h += '<p class="sq-week-state">이번 주 미션 ' + ms.done + ' / ' + ms.total + (nowDone ? ' · 🎉 이번 주 완료!' : '') + '</p>';
    h += '<div class="sq-end-btns">';
    if (next) h += '<button type="button" class="hc-btn primary" onclick="app.hcQuizStart(\'' + next + '\')">다음 과목: ' + SUBJECT_META[next].icon + ' ' + esc(subjectLabel(next, stage.id)) + ' ▶</button>';
    h += '<button type="button" class="hc-btn" onclick="app.hcQuizStart(\'' + z.sk + '\')">🔄 다시 풀기</button>';
    h += '<button type="button" class="hc-btn" onclick="app.hcQuizClose()">닫기</button>';
    h += '</div></div>';
    quizModal().innerHTML = h;
    if (nowDone && !wasDone) {
      if (this.playFanfare) { try { this.playFanfare(); } catch (e) {} }
      if (this.showToast) this.showToast('🎉 ' + childName + ' ' + stage.name + ' ' + (z.week + 1) + '주차 완료! 칭찬 도장을 보내 주세요.', 3200);
      if (this.speak) this.speak('이번 주 미션을 모두 끝냈어요! 정말 대단해요!', 'ko-KR');
    } else {
      if (this.playSuccess) { try { this.playSuccess(); } catch (e) {} }
      if (this.speak) this.speak(stars === 3 ? '최고예요! 별 세 개!' : '잘했어요!', 'ko-KR');
    }
    this._hcQuiz = null;
    this.renderHomeClass();
  };

  EduApp.prototype.hcQuizClose = function () {
    if (this._hcQuiz) clearTimeout(this._hcQuiz.memoTimer);
    this._hcQuiz = null;
    var m = document.getElementById('hcQuizModal');
    if (m) m.remove();
    document.body.classList.remove('sq-open');
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    this.renderHomeClass();
  };

  // ---- 탭 전환에 연결 -------------------------------------------------------
  var origSwitch = EduApp.prototype.switchTab;
  EduApp.prototype.switchTab = function (tabId) {
    origSwitch.call(this, tabId);
    if (tabId !== 'homeclass' && document.getElementById('hcQuizModal')) {
      this._hcQuiz = null;
      document.getElementById('hcQuizModal').remove();
      document.body.classList.remove('sq-open');
    }
    if (tabId === 'homeclass') {
      try { this.renderHomeClass(); } catch (e) { console.error('Suso render error:', e); }
    }
  };
})();
