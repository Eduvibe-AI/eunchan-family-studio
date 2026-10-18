const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync((process.argv[2] || require('path').resolve(__dirname, '..')) + '/games_engine.js', 'utf8');
const toasts = [];
const logs = [];
class EduApp {
  constructor(){ this.currentProfile='eunchan'; this.currentTab='baduk'; }
  playPop(){} playSuccess(){} playFanfare(){} triggerConfetti(){} playBeep(){} playStoneSound(){} speak(){}
  showToast(m){ toasts.push(m); }
  logChildActivity(...a){ logs.push(a); }
  drawBadukBoard(){} updateBadukHUD(){}
}
const el = () => ({ style:{}, classList:{toggle(){},add(){},remove(){}}, addEventListener(){}, textContent:'' });
const sandbox = { window: {}, document: { getElementById: () => el(), querySelectorAll: () => [], addEventListener(){} }, EduApp, console, setTimeout, clearTimeout, Math };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(src.replace(/^\s*\(function\(\)/, '(function()'), sandbox);
EduApp.prototype.drawBadukBoard = function(){}; EduApp.prototype.updateBadukHUD = function(){}; EduApp.prototype.playStoneSound = function(){};
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const mk = (type, opp, color, lvl) => { const a = new EduApp(); a.badukGameType=type; a.badukBoardSize=9; a.badukOpponent=opp; a.badukPlayerColor=color; a.badukAiLevel=lvl||'lv2'; a.badukRule='capture5'; a.resetBadukGame(); return a; };
const count = a => a.badukBoard.flat().filter(x=>x!==0).length;
(async () => {
  // 1. PvE 흑: 내가 두고 AI가 둔 뒤 무르기 -> 판이 비고 내 차례
  let a = mk('omok','pve','black');
  a.placeBadukStone(4,4); await sleep(700);
  ok(count(a)===2 && a.badukTurn===1, '1a AI replied, my turn');
  a.undoBadukMove();
  ok(count(a)===0 && a.badukTurn===1 && a.badukMoveHistory.length===0, '1b undo removes both moves, my turn');
  // 2. 무르기 직후 AI가 다시 두지 않는다
  await sleep(700);
  ok(count(a)===0, '2 no stray AI move after undo');
  // 3. AI 생각 중 무르기 -> 토스트, 상태 유지
  a = mk('omok','pve','black'); a.placeBadukStone(4,4); toasts.length=0; a.undoBadukMove();
  ok(a.badukMoveHistory.length===1 && toasts.length===1, '3 undo while AI thinking is blocked with toast');
  await sleep(700);
  // 4. 빈 판에서 무르기 -> 토스트
  a = mk('omok','pvp','black'); toasts.length=0; a.undoBadukMove();
  ok(toasts.length===1, '4 empty undo gives feedback');
  // 5. 게임 종료 후 무르기 (오목 5목, PvP)
  a = mk('omok','pvp','black');
  [[0,0],[0,1],[1,0],[1,1],[2,0],[2,1],[3,0],[3,1],[4,0]].forEach(([x,y])=>a.placeBadukStone(x,y));
  ok(a.badukIsGameOver===true, '5a game over detected');
  a.undoBadukMove();
  ok(a.badukIsGameOver===false && a.badukTurn===1 && a.badukBoard[0][4]===0, '5b undo works after game over');
  // 6. AI가 이긴 직후 무르기 (PvE) -> 내 차례로 복귀, AI 즉시 재착수 없음
  a = mk('omok','pve','black');
  a.badukBoard[0][0]=2;a.badukBoard[0][1]=2;a.badukBoard[0][2]=2;a.badukBoard[0][3]=2;
  a.badukMoveHistory=[{x:8,y:8,player:1,captures:[]},{x:0,y:0,player:2,captures:[]},{x:8,y:7,player:1,captures:[]},{x:0,y:1,player:2,captures:[]},{x:7,y:8,player:1,captures:[]},{x:0,y:2,player:2,captures:[]},{x:7,y:7,player:1,captures:[]},{x:0,y:3,player:2,captures:[]}];
  a.badukBoard[8][8]=1;a.badukBoard[7][8]=1;a.badukBoard[8][7]=1;a.badukBoard[7][7]=1;
  a.badukTurn=1; a.placeBadukStone(5,5); await sleep(700);
  const before = count(a);
  if (a.badukIsGameOver) { a.undoBadukMove(); ok(a.badukIsGameOver===false && a.badukTurn===1 && count(a)===before-2, '6 undo after AI win returns to my turn'); }
  else { ok(true, '6 (AI did not win in this setup, skipped)'); }
  await sleep(700);
  // 7. 바둑 모드 따먹기 후 무르기 -> 잡힌 돌 복구 + 포획 수 복구
  a = mk('baduk','pvp','black');
  a.placeBadukStone(1,0); a.placeBadukStone(0,0); a.placeBadukStone(0,1);
  ok(a.badukBoard[0][0]===0 && a.badukBlackCaptures===1, '7a capture happened');
  a.undoBadukMove();
  ok(a.badukBoard[0][0]===2 && a.badukBlackCaptures===0 && a.badukBoard[1][0]===0 && a.badukTurn===1, '7b undo restores captured stone and score');
  // 8. 패스 기록 후 무르기 -> 순서 유지
  a = mk('baduk','pvp','black');
  a.placeBadukStone(4,4); a.passBadukMove(); a.placeBadukStone(5,5);
  a.undoBadukMove(); ok(a.badukBoard[5][5]===0 && a.badukTurn===1 && a.badukMoveHistory.length===2, '8a undo the move after a pass');
  a.undoBadukMove(); ok(a.badukMoveHistory.length===1 && a.badukTurn===2 && a.badukBoard[4][4]===1, '8b undo the pass itself keeps stone');
  // 9. 새 대국 시작 시 예전 AI 타이머 취소
  a = mk('omok','pve','black'); a.placeBadukStone(4,4); a.resetBadukGame(); await sleep(700);
  ok(count(a)===0, '9 stale AI timer cancelled by reset');
  // 10. 백돌 선택 시 AI 선공 + 전부 무르면 AI가 다시 선공
  a = mk('omok','pve','white'); await sleep(800);
  ok(count(a)===1 && a.badukTurn===2, '10a AI opened as black');
  a.placeBadukStone(0,0); await sleep(700);
  a.undoBadukMove(); await sleep(700);
  ok(count(a)===1 && a.badukTurn===2, '10b undo to start makes AI open again');
  // 11. 승리 시 활동 기록
  logs.length = 0; a = mk('omok','pvp','black');
  [[0,0],[0,1],[1,0],[1,1],[2,0],[2,1],[3,0],[3,1],[4,0]].forEach(([x,y])=>a.placeBadukStone(x,y));
  ok(logs.length===1 && logs[0][0]==='baduk', '11 win is logged for parents');
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();


