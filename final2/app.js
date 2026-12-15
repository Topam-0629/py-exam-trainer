/* 소프트웨어와 생활 기말 객관식 대비 */
(function(){
'use strict';
var BANK = window.BANK;
var $ = function(s){return document.querySelector(s)};
var main = $('#main'), nav = $('#nav'), btnPrev = $('#prev'), btnNext = $('#next'), prog = $('#prog');
var NUMS = ['①','②','③','④','⑤'];
var PKEY = 'swfinal2-profiles', SKEY = 'swfinal2-v1:', TABKEY = 'swfinal2-tab';
var CH = {}; BANK.chapters.forEach(function(c){ CH[c.id] = c; });

/* ---------- 저장 ---------- */
function lsGet(k, d){ try{ var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }
function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
var profiles = lsGet(PKEY, []);
var P = null, S = null;
function blank(){ return {pos:{}, solved:{}, wrong:{}, cleared:{}, time:0, mocks:{}}; }
function load(id){ S = lsGet(SKEY + id, null) || blank(); ['pos','solved','wrong','cleared','mocks'].forEach(function(k){ if(!S[k]) S[k] = {}; }); if(!S.time) S.time = 0; if(!S.m1){ var u = S.pos.u4; if(u != null){ var gone = [14,16,17,18,19,20,21], d = 0; gone.forEach(function(g){ if(g < u) d++; }); S.pos.u4 = gone.indexOf(u) >= 0 ? Math.max(0, u - d) : u - d; } S.m1 = 1; } if(!S.m2){ if(S.pos.suhang != null && S.pos.suhang > 10) S.pos.suhang++; S.m2 = 1; } }
function save(){ if(P) lsSet(SKEY + P.id, S); }

/* ---------- 유틸 ---------- */
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function md(s){ return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code style="font-family:var(--f-mono);color:#d6f5e4">$1</code>'); }
function toast(t){ var d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function(){ d.remove(); }, 2200); }
function fmt(s){ s = Math.floor(s); var h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return h + ':' + (m<10?'0':'') + m + ':' + (x<10?'0':'') + x; }
function isCodey(t){ return /[(){};=\[\]]/.test(t) && /[a-zA-Z_]/.test(t) && !/[가-힣]{4,}/.test(t); }
function mcqCount(c){ return c.steps.filter(function(s){ return s.t === 'mcq'; }).length; }
function skey(c, j){ var s = c.steps[j]; return c.id + '-' + (s && s.k != null ? s.k : j); }
function chPct(c){ var n = 0, ok = 0; c.steps.forEach(function(s, i){ if(s.t === 'mcq'){ n++; if(S.solved[skey(c, i)]) ok++; } }); return n ? Math.round(ok * 100 / n) : 0; }
function findQ(key){ var m = key.match(/^(m\d+)-(\d+)$/); if(m){ var k = +m[1].slice(1) - 1; return BANK.mocks[k] && BANK.mocks[k][+m[2]]; } var i = key.lastIndexOf('-'); var c = CH[key.slice(0, i)]; if(!c) return; for(var j = 0; j < c.steps.length; j++){ if(skey(c, j) === key) return c.steps[j]; } }

/* ---------- 타이머 ---------- */
var last = Date.now();
setInterval(function(){
  var now = Date.now(), dt = (now - last) / 1000; last = now;
  if(!P || document.hidden || dt > 5) return;
  S.time += dt; $('#tm').textContent = fmt(S.time);
  if(Math.floor(S.time) % 5 === 0) save();
  if(view && view.mock && !view.mockDone){ var mt = $('#mt'); if(mt) mt.textContent = fmt(mockElapsed()); }
}, 1000);
document.addEventListener('visibilitychange', function(){ last = Date.now(); save(); });
window.addEventListener('pagehide', save);
$('#tmr').onclick = function(){ if(!P) return; if(confirm('공부 시간을 0으로 되돌릴까요? (진도는 그대로예요)')){ S.time = 0; save(); $('#tm').textContent = fmt(0); } };

/* ---------- 프로필 ---------- */
function pickProfile(){
  var ov = $('#ov'); ov.hidden = false;
  var list = profiles.map(function(p){ var s = lsGet(SKEY + p.id, null); var t = s ? fmt(s.time || 0) : '0:00:00'; return '<button data-id="' + p.id + '">' + esc(p.name) + '<span>공부 ' + t + '</span></button>'; }).join('');
  ov.innerHTML = '<div class="card"><div class="tag">프로필</div><h2>누가 공부하나요?</h2>' +
    (list ? '<div class="plist">' + list + '</div><div class="muted">처음이면 아래에 이름을 넣어 주세요.</div>' : '<div class="muted">이름을 넣으면 그 이름으로 진도가 저장돼요.</div>') +
    '<input type="text" id="pn" placeholder="이름 (예: 용가리)" maxlength="20"><button class="btn pri" id="pgo" style="width:100%">시작하기</button></div>';
  ov.querySelectorAll('.plist button').forEach(function(b){ b.onclick = function(){ use(b.dataset.id); }; });
  var go = function(){ var n = $('#pn').value.trim(); if(!n){ $('#pn').focus(); return; }
    var ex = profiles.filter(function(p){ return p.name === n; })[0];
    if(ex){ use(ex.id); return; }
    var p = {id: 'p' + Date.now().toString(36), name: n}; profiles.push(p); lsSet(PKEY, profiles); use(p.id); };
  $('#pgo').onclick = go; $('#pn').onkeydown = function(e){ if(e.key === 'Enter') go(); };
  if(!list) setTimeout(function(){ $('#pn').focus(); }, 50);
}
function use(id){
  if(P) save();
  P = profiles.filter(function(p){ return p.id === id; })[0]; if(!P) return pickProfile();
  load(id); try{ sessionStorage.setItem(TABKEY, id); }catch(e){}
  $('#ov').hidden = true; $('#whoname').textContent = P.name; $('#tm').textContent = fmt(S.time);
  route();
}
$('#who').onclick = function(){ if(view && view.mock && !view.mockDone && !confirm('모의고사 중이에요. 답은 저장돼 있어요. 프로필을 바꿀까요?')) return; pickProfile(); };

/* ---------- 화면 ---------- */
var view = null;
function setNav(show){ nav.hidden = !show; }
function home(){
  view = {home: true}; setNav(false); location.hash = '';
  var groups = [['개념 · 문제로 익히기', BANK.concept], ['코드 따라가기', BANK.code]];
  var h = '<h1>기말 <em>객관식</em> 대비</h1><p class="sub">교과서 1~4단원 + 수업 PPT. 개념은 짧은 요약 뒤 10초짜리 문제로 익히고, 코드는 한 줄씩 따라가요. 모의고사는 실제 시험처럼 개념 20% + 코드 80%예요. 문제를 맞혀야 다음으로 넘어가요.</p>';
  var no = 0;
  groups.forEach(function(g){
    if(!g[1].some(function(id){ return CH[id]; })) return;
    var mins = g[1].reduce(function(a, id){ return a + (CH[id] ? CH[id].minutes : 0); }, 0);
    h += '<div class="sec">' + g[0] + ' · 약 ' + mins + '분</div><div class="grid">';
    g[1].forEach(function(id){ var c = CH[id]; if(!c) return; no++; var p = chPct(c);
      h += '<button class="ch' + (p === 100 ? ' done' : '') + '" data-ch="' + id + '"><div class="no">' + no + '</div><div class="tt"><div>' + esc(c.title) + '</div><span>' + c.minutes + '분 · 문제 ' + mcqCount(c) + '개</span></div><div class="bar"><i style="width:' + p + '%"></i></div><div class="pct">' + p + '%</div></button>'; });
    h += '</div>';
  });
  h += '<div class="sec">모의고사 · 약 ' + BANK.mockMinutes + '분</div><div class="grid">';
  BANK.mocks.forEach(function(m, k){ var r = S.mocks['m' + (k + 1)] || {}; var st = r.done ? r.score + ' / ' + m.length + '점' : (r.answers && r.answers.some(function(x){ return x != null; }) ? '푸는 중' : '');
    h += '<button class="ch mock' + (r.done ? ' done' : '') + '" data-mock="' + k + '"><div class="no">M' + (k + 1) + '</div><div class="tt"><div>모의고사 ' + (k + 1) + '회</div><span>' + m.length + '문제 · 약 ' + Math.round(BANK.mockMinutes / BANK.mocks.length) + '분 · 다 풀고 제출하면 채점</span></div><div class="pct" style="width:auto;color:var(--gold)">' + st + '</div></button>'; });
  var wn = wrongList().length;
  h += '<button class="ch" data-wrong="1"><div class="no" style="color:var(--bad)">✕</div><div class="tt"><div>오답 노트</div><span>틀렸던 문제만 다시 풀기 · 맞히면 빠져요</span></div><div class="pct" style="width:auto;color:var(--bad)">' + wn + '개</div></button></div>';
  main.innerHTML = h;
  main.querySelectorAll('[data-ch]').forEach(function(b){ b.onclick = function(){ openCh(b.dataset.ch); }; });
  main.querySelectorAll('[data-mock]').forEach(function(b){ b.onclick = function(){ openMock(+b.dataset.mock); }; });
  main.querySelector('[data-wrong]').onclick = openWrong;
  window.scrollTo(0, 0);
}

/* ---------- 학습 장 ---------- */
function openCh(id, idx){
  var c = CH[id]; if(idx == null) idx = S.pos[id] || 0;
  if(idx >= c.steps.length) idx = 0;
  view = {ch: id, idx: idx}; S.pos[id] = idx; save(); location.hash = 'c/' + id;
  renderStep();
}
function renderStep(){
  var c = CH[view.ch], i = view.idx, s = c.steps[i], key = skey(c, i);
  if(i >= c.steps.length) return chDone();
  var dots = '<div class="dots">' + c.steps.map(function(x, j){ return '<i class="' + (j === i ? 'cur' : (j < i || S.solved[skey(c, j)] ? 'd' : '')) + '"></i>'; }).join('') + '</div>';
  var h = '<div class="muted" style="margin-bottom:6px">' + esc(c.title) + '</div>' + dots;
  if(s.t === 'card'){
    h += '<div class="card"><div class="tag">핵심 정리</div><h2>' + esc(s.title) + '</h2><ul>' + (s.points || []).map(function(p){ return '<li>' + md(p) + '</li>'; }).join('') + '</ul>' + (s.code ? '<pre>' + esc(s.code) + '</pre>' : '') + (s.src ? '<div class="src">' + esc(s.src) + '</div>' : '') + '</div>';
    main.innerHTML = h; setNav(true); btnNext.disabled = false;
  } else {
    var solved = !!S.solved[key];
    h += (solved ? '' : '<div class="todo"><b>할 일</b> · 보기 중 정답을 클릭하세요 (키보드 1~5). 맞혀야 다음으로 넘어가요.</div>');
    h += qHtml(s, 'Q');
    main.innerHTML = h; setNav(true);
    var picked = {};
    bindChoices(s, function(k, el){
      if(S.solved[key]) return;
      if(k === s.answer){
        el.classList.add('ok'); S.solved[key] = true; if(S.wrong[key]) S.cleared[key] = false; save();
        lockChoices(); showFb(true, s); btnNext.disabled = false; var td = main.querySelector('.todo'); if(td) td.remove();
      } else if(!picked[k]){
        picked[k] = 1; el.classList.add('no'); el.disabled = true; S.wrong[key] = (S.wrong[key] || 0) + 1; save();
        showFb(false, s);
      }
    });
    if(solved){ markAnswer(s); lockChoices(); showFb(true, s, true); }
    btnNext.disabled = !solved;
  }
  btnPrev.disabled = i === 0;
  prog.textContent = (i + 1) + ' / ' + c.steps.length;
  btnNext.textContent = i === c.steps.length - 1 ? '장 끝내기 ✓' : '다음 →';
  btnPrev.onclick = function(){ if(view.idx > 0){ view.idx--; S.pos[c.id] = view.idx; save(); renderStep(); window.scrollTo(0, 0); } };
  btnNext.onclick = function(){ if(btnNext.disabled) return; view.idx++; S.pos[c.id] = view.idx; save(); renderStep(); window.scrollTo(0, 0); };
}
function chDone(){
  var c = CH[view.ch], order = BANK.concept.concat(BANK.code), j = order.indexOf(c.id), nx = order[j + 1];
  S.pos[c.id] = 0; save(); setNav(false);
  var wrongHere = Object.keys(S.wrong).filter(function(k){ return k.indexOf(c.id + '-') === 0 && !S.cleared[k]; }).length;
  main.innerHTML = '<div class="card" style="text-align:center;padding:40px 24px"><div class="big">CLEAR</div><h2 style="margin:16px 0 6px">' + esc(c.title) + ' 끝!</h2><p class="muted">이 장에서 한 번이라도 틀린 문제 ' + wrongHere + '개는 오답 노트에 모였어요.</p><div class="row" style="justify-content:center;margin-top:18px">' +
    '<button class="btn" id="gh">처음 화면</button>' + (nx ? '<button class="btn pri" id="gn">다음 장: ' + esc(CH[nx].title) + ' →</button>' : '<button class="btn pri" id="gm">모의고사 풀기 →</button>') + '</div></div>';
  $('#gh').onclick = home; if(nx) $('#gn').onclick = function(){ openCh(nx, 0); }; else $('#gm').onclick = function(){ openMock(0); };
}

/* ---------- 문제 공통 ---------- */
function qHtml(s, label){
  var code = s.code ? '<pre>' + esc(s.code) + '</pre>' : '';
  var box = s.box ? '<div class="box">' + md(s.box) + '</div>' : '';
  if(s.table) box = '<pre class="tbl">' + esc(s.table) + '</pre>' + box;
  var chs = s.choices.map(function(t, k){ return '<button class="c' + (isCodey(t) ? ' code' : '') + '" data-k="' + k + '"><span class="n">' + (k + 1) + '</span><span>' + md(t) + '</span></button>'; }).join('');
  return '<div class="card"><div class="tag q">' + label + '</div><div class="q">' + md(s.q) + '</div>' + box + code + '<div class="chs">' + chs + '</div><div id="fb"></div>' + (s.src ? '<div class="src">' + esc(s.src) + '</div>' : '') + '</div>';
}
function bindChoices(s, fn){ main.querySelectorAll('.c').forEach(function(b){ b.onclick = function(){ if(!b.disabled) fn(+b.dataset.k, b); }; }); }
function lockChoices(){ main.querySelectorAll('.c').forEach(function(b){ b.disabled = true; }); }
function markAnswer(s){ var b = main.querySelector('.c[data-k="' + s.answer + '"]'); if(b) b.classList.add('ok'); }
function showFb(ok, s, again){
  var fb = $('#fb'); if(!fb) return;
  fb.innerHTML = ok ? '<div class="fb ok"><div class="h">' + (again ? '이미 맞힌 문제 · 정답 ' + NUMS[s.answer] : '정답!') + '</div>' + md(s.explain || '') + '</div>'
    : '<div class="fb no"><div class="h">아니에요. 다시 골라 보세요.</div>' + md(hintOf(s)) + '</div>';
}
function hintOf(s){ return '힌트: 문제의 핵심어를 다시 읽고, 위 핵심 정리 카드를 떠올려 보세요.' + (s.src ? ' (' + esc(s.src) + ')' : ''); }

/* ---------- 모의고사 ---------- */
function mockState(k){ var id = 'm' + (k + 1); var r = S.mocks[id]; if(!r){ r = S.mocks[id] = {answers: BANK.mocks[k].map(function(){ return null; }), done: false, elapsed: 0}; } return r; }
function mockElapsed(){ var r = mockState(view.mock - 1); return r.elapsed + (view.t0 ? (Date.now() - view.t0) / 1000 : 0); }
function flushMockTime(){ if(view && view.mock && !view.mockDone && view.t0){ var r = mockState(view.mock - 1); r.elapsed += (Date.now() - view.t0) / 1000; view.t0 = Date.now(); save(); } }
document.addEventListener('visibilitychange', function(){ if(document.hidden) flushMockTime(); else if(view && view.mock) view.t0 = Date.now(); });
function openMock(k, qi){
  flushMockTime();
  var r = mockState(k);
  view = {mock: k + 1, qi: qi || 0, mockDone: r.done, t0: r.done ? 0 : Date.now()}; location.hash = 'mock' + (k + 1);
  r.done ? mockResult() : renderMockQ();
}
function renderMockQ(){
  var k = view.mock - 1, qs = BANK.mocks[k], r = mockState(k), i = view.qi, s = qs[i];
  var grid = '<div class="mgrid">' + qs.map(function(_, j){ return '<button data-j="' + j + '" class="' + (j === i ? 'cur' : (r.answers[j] != null ? 'a' : '')) + '">' + (j + 1) + '</button>'; }).join('') + '</div>';
  var answered = r.answers.filter(function(x){ return x != null; }).length;
  main.innerHTML = '<div class="row"><h1 style="font-size:26px;margin:0">모의고사 ' + view.mock + '회</h1><div class="sp"></div><div class="pill">⏱ <b id="mt">' + fmt(mockElapsed()) + '</b><span class="muted">/ 목표 ' + Math.round(BANK.mockMinutes / BANK.mocks.length) + '분</span></div></div>' +
    '<p class="muted" style="margin:6px 0 0">답을 고르고 넘어가세요. 채점은 마지막에 <b style="color:var(--gold)">제출</b>을 누르면 해요. (' + answered + ' / ' + qs.length + ' 답함)</p>' + grid + qHtml(s, (i + 1) + '번');
  if(r.answers[i] != null){ var b = main.querySelector('.c[data-k="' + r.answers[i] + '"]'); if(b) b.classList.add('sel'); }
  bindChoices(s, function(kk){ r.answers[i] = kk; save(); if(i < qs.length - 1){ view.qi++; } renderMockQ(); });
  main.querySelectorAll('.mgrid button').forEach(function(b){ b.onclick = function(){ view.qi = +b.dataset.j; renderMockQ(); }; });
  setNav(true);
  btnPrev.disabled = i === 0; btnPrev.onclick = function(){ if(view.qi > 0){ view.qi--; renderMockQ(); } };
  prog.textContent = (i + 1) + ' / ' + qs.length;
  btnNext.disabled = false;
  if(i === qs.length - 1){ btnNext.textContent = '제출하고 채점'; btnNext.onclick = submitMock; }
  else { btnNext.textContent = '다음 →'; btnNext.onclick = function(){ view.qi++; renderMockQ(); window.scrollTo(0, 0); }; }
}
function submitMock(){
  var k = view.mock - 1, qs = BANK.mocks[k], r = mockState(k);
  var empty = r.answers.filter(function(x){ return x == null; }).length;
  if(empty && !confirm('아직 안 고른 문제가 ' + empty + '개 있어요. 그래도 제출할까요?')) return;
  flushMockTime(); r.done = true; r.score = 0;
  qs.forEach(function(s, j){ var key = 'm' + (k + 1) + '-' + j; if(r.answers[j] === s.answer) r.score++; else { S.wrong[key] = (S.wrong[key] || 0) + 1; S.cleared[key] = false; } });
  view.mockDone = true; view.qi = -1; save(); mockResult();
}
function mockResult(){
  var k = view.mock - 1, qs = BANK.mocks[k], r = mockState(k), i = view.qi;
  var grid = '<div class="mgrid">' + qs.map(function(s, j){ return '<button data-j="' + j + '" class="' + (j === i ? 'cur' : (r.answers[j] === s.answer ? 'ok' : 'no')) + '">' + (j + 1) + '</button>'; }).join('') + '</div>';
  var h = '<div class="card" style="text-align:center"><div class="muted">모의고사 ' + view.mock + '회 결과 · 걸린 시간 ' + fmt(r.elapsed) + '</div><div class="big" style="margin:10px 0">' + r.score + ' <span style="font-size:30px;color:var(--fg2)">/ ' + qs.length + '</span></div><div class="muted">번호를 누르면 해설을 볼 수 있어요. 틀린 문제는 오답 노트에 들어갔어요.</div>' + grid +
    '<div class="row" style="justify-content:center"><button class="btn" id="mh">처음 화면</button><button class="btn" id="mr">다시 풀기</button>' + (BANK.mocks[k + 1] ? '<button class="btn pri" id="mn">' + (k + 2) + '회 풀기 →</button>' : '<button class="btn pri" id="mw">오답 노트 →</button>') + '</div></div>';
  if(i >= 0){
    var s = qs[i];
    h += '<div style="height:14px"></div>' + qHtml(s, (i + 1) + '번 해설');
  }
  main.innerHTML = h; setNav(false);
  if(i >= 0){ var s2 = qs[i]; lockChoices(); markAnswer(s2); if(r.answers[i] != null && r.answers[i] !== s2.answer){ var b = main.querySelector('.c[data-k="' + r.answers[i] + '"]'); if(b) b.classList.add('no'); }
    $('#fb').innerHTML = '<div class="fb ' + (r.answers[i] === s2.answer ? 'ok' : 'no') + '"><div class="h">' + (r.answers[i] === s2.answer ? '맞힘' : (r.answers[i] == null ? '안 고름' : '내 답 ' + NUMS[r.answers[i]])) + ' · 정답 ' + NUMS[s2.answer] + '</div>' + md(s2.explain || '') + '</div>'; }
  main.querySelectorAll('.mgrid button').forEach(function(b){ b.onclick = function(){ view.qi = +b.dataset.j; mockResult(); }; });
  $('#mh').onclick = home;
  $('#mr').onclick = function(){ if(confirm('이 회차 답을 지우고 다시 풀까요? (오답 노트는 그대로)')){ delete S.mocks['m' + view.mock]; save(); openMock(k); } };
  if($('#mn')) $('#mn').onclick = function(){ openMock(k + 1); };
  if($('#mw')) $('#mw').onclick = openWrong;
}

/* ---------- 오답 노트 ---------- */
function wrongList(){ return Object.keys(S.wrong).filter(function(k){ return !S.cleared[k] && findQ(k); }); }
function openWrong(){
  flushMockTime();
  var list = wrongList();
  view = {wrong: list, wi: 0}; location.hash = 'wrong';
  if(!list.length){ setNav(false); main.innerHTML = '<div class="card" style="text-align:center;padding:40px"><div class="big" style="font-size:44px">텅 비었어요</div><p class="muted">틀린 문제가 없거나 다 다시 맞혔어요.</p><button class="btn pri" id="wh">처음 화면</button></div>'; $('#wh').onclick = home; return; }
  renderWrong();
}
function renderWrong(){
  var list = view.wrong, i = view.wi;
  if(i >= list.length){ view.wrong = wrongList(); view.wi = 0; if(!view.wrong.length) return openWrong(); toast('한 바퀴 끝! 남은 ' + view.wrong.length + '개를 다시 돌아요.'); return renderWrong(); }
  var key = list[i], s = findQ(key), done = false;
  main.innerHTML = '<div class="muted" style="margin-bottom:10px">오답 노트 · 남은 문제 ' + wrongList().length + '개</div><div class="todo"><b>할 일</b> · 한 번에 맞히면 오답 노트에서 빠져요.</div>' + qHtml(s, '다시 풀기');
  var first = true;
  bindChoices(s, function(k, el){
    if(done) return;
    if(k === s.answer){ el.classList.add('ok'); done = true; lockChoices(); if(first){ S.cleared[key] = true; } save(); showFb(true, s); $('#fb').insertAdjacentHTML('afterbegin', first ? '' : '<div class="muted" style="margin-bottom:6px">두 번째 이후에 맞혀서 오답 노트에 남아요.</div>'); btnNext.disabled = false; }
    else { first = false; el.classList.add('no'); el.disabled = true; showFb(false, s); }
  });
  setNav(true); btnPrev.disabled = true; btnNext.disabled = true; btnNext.textContent = '다음 →'; prog.textContent = (i + 1) + ' / ' + list.length;
  btnNext.onclick = function(){ if(btnNext.disabled) return; view.wi++; renderWrong(); window.scrollTo(0, 0); };
}

/* ---------- 키보드 ---------- */
document.addEventListener('keydown', function(e){
  if(e.target.tagName === 'INPUT' || !$('#ov').hidden) return;
  if(e.key >= '1' && e.key <= '5'){ var b = main.querySelector('.c[data-k="' + (+e.key - 1) + '"]'); if(b && !b.disabled) b.click(); }
  else if((e.key === 'Enter' || e.key === 'ArrowRight') && !nav.hidden && !btnNext.disabled){ e.preventDefault(); btnNext.click(); }
  else if(e.key === 'ArrowLeft' && !nav.hidden && !btnPrev.disabled){ btnPrev.click(); }
});

/* ---------- 이동 ---------- */
$('#home').onclick = function(){ flushMockTime(); home(); };
function route(){
  var h = location.hash.slice(1), m;
  if((m = h.match(/^mock(\d)?$/))){ var k = m[1] ? +m[1] - 1 : 0; if(BANK.mocks[k]) return openMock(k); }
  if((m = h.match(/^c\/(\w+)$/)) && CH[m[1]]) return openCh(m[1]);
  if(h === 'wrong') return openWrong();
  home();
}
var tab = null; try{ tab = sessionStorage.getItem(TABKEY); }catch(e){}
if(tab && profiles.some(function(p){ return p.id === tab; })) use(tab);
else pickProfile();
})();
