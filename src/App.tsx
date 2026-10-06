import { useState } from 'react';
import pz01Url from './content/problems/pz01.json?url';
import pz02Url from './content/problems/pz02.json?url';
import pz03Url from './content/problems/pz03.json?url';
import { Board } from './Board';
import { loadProblem, ProblemLoadError } from './domain/loadProblem';
import { advanceAfterSuccess, assessSession, createPuzzleSession, resetPuzzleSession, setSessionPlacement } from './domain/gameSession';
import type { Placement, ProblemDefinition, PuzzleSession } from './domain/problem';
import './App.css';

const catalog = [
  { id: 'PZ01', title: '길을 이어요', difficulty: '쉬움', color: '#84a783', url: pz01Url },
  { id: 'PZ02', title: '조각을 돌려요', difficulty: '회전', color: '#e6aa61', url: pz02Url },
  { id: 'PZ03', title: '다른 길도 찾아요', difficulty: '도전', color: '#9b8ac1', url: pz03Url },
];
const emptySession = (): PuzzleSession => ({ screen: 'welcome', problemId: null, placements: {}, selectedPieceId: null, assessment: 'idle' });

function App() {
  const [session, setSession] = useState<PuzzleSession>(emptySession);
  const [problem, setProblem] = useState<ProblemDefinition | null>(null);
  const [problemIndex, setProblemIndex] = useState(0);
  const [loadingIndex, setLoadingIndex] = useState<number | null>(null);
  const [loadMessage, setLoadMessage] = useState('');
  const [resetKey, setResetKey] = useState(0);
  const [showHint, setShowHint] = useState(true);

  const selectProblem = async (index: number) => {
    setLoadingIndex(index);
    setLoadMessage('');
    try {
      const nextProblem = await loadProblem(catalog[index]!.url);
      setProblem(nextProblem);
      setProblemIndex(index);
      setSession(createPuzzleSession(nextProblem.id));
      setResetKey((key) => key + 1);
      setShowHint(true);
    } catch (error) {
      setProblem(null);
      setSession({ ...emptySession(), screen: 'problem-list' });
      setLoadMessage(error instanceof ProblemLoadError ? error.message : '문제 콘텐츠를 열 수 없어요. 목록에서 다시 골라 주세요.');
    } finally {
      setLoadingIndex(null);
    }
  };

  const openList = () => {
    setProblem(null);
    setLoadMessage('');
    setSession({ ...emptySession(), screen: 'problem-list' });
  };
  const checkAnswer = () => {
    if (problem) setSession((current) => assessSession(current, problem));
  };
  const restart = () => {
    if (problem) {
      setSession((current) => resetPuzzleSession(current, problem.id));
      setResetKey((key) => key + 1);
    }
  };
  const nextProblem = () => {
    if (session.assessment !== 'correct') return;
    const following = problemIndex + 1;
    if (following < catalog.length) void selectProblem(following);
    else setSession((current) => advanceAfterSuccess(current, null));
  };
  const changePlacement = (instanceId: string, placement: Placement | null) => {
    setSession((current) => setSessionPlacement(current, instanceId, placement));
  };

  return <main className="demo-shell">
    <div className="demo-banner"><span className="banner-mark">✦</span><span>자체 제작 데모 · 실제 교구 규칙 반영 전</span></div>
    <header>
      <span className="eyebrow">THINKPLAY · PAD PUZZLE</span>
      <h1>손끝으로 길을 만들어 봐요</h1>
      <p>조각을 직접 움직이며 길을 완성해 보세요. 틀려도 다시 바꿔 볼 수 있어요.</p>
    </header>

    {session.screen === 'welcome' && <section className="welcome-card">
      <div className="welcome-art" aria-hidden="true"><span>●</span><i/><b>●</b></div>
      <h2>조각을 놓고, 돌리고, 연결해요</h2>
      <p>읽기보다 먼저 손으로 시도할 수 있는 5×5 퍼즐 데모예요.</p>
      <button className="primary-button" onClick={openList}>퍼즐 시작하기 <span>→</span></button>
    </section>}

    {session.screen === 'problem-list' && <section className="list-section">
      <div className="section-heading"><div><span className="eyebrow">CHOOSE A PUZZLE</span><h2>어떤 퍼즐을 해볼까요?</h2></div><span className="progress-pill">문제 3개</span></div>
      {loadMessage && <div className="load-alert" role="alert">{loadMessage}<button onClick={() => setLoadMessage('')}>닫기</button></div>}
      <div className="problem-grid">{catalog.map((item, index) => <button className="problem-card" key={item.id} onClick={() => void selectProblem(index)} disabled={loadingIndex !== null}>
        <span className="problem-number" style={{ backgroundColor: item.color }}>{String(index + 1).padStart(2, '0')}</span>
        <span className="problem-copy"><strong>{item.title}</strong><small>{item.difficulty} · 자체 데모</small></span>
        <span className="card-arrow">{loadingIndex === index ? '…' : '→'}</span>
      </button>)}</div>
      <button className="text-button" onClick={() => setSession(emptySession())}>처음 화면</button>
    </section>}

    {session.screen === 'puzzle' && problem && <section className="puzzle-section">
      <div className="puzzle-topbar">
        <button className="back-button" onClick={openList} aria-label="문제 목록으로">← <span>목록</span></button>
        <div className="puzzle-title"><span>문제 {String(problemIndex + 1).padStart(2, '0')} / 03</span><strong>{problem.title}</strong></div>
        <span className="progress-pill">{catalog[problemIndex]?.difficulty}</span>
      </div>
      <div className="puzzle-layout">
        <aside className="prompt-card"><span className="card-icon">✦</span><h2>시작에서 끝까지</h2><p>{problem.instruction}</p><div className="endpoints"><span><i className="start-dot"/>시작</span><span><i className="end-dot"/>끝</span></div><small className="own-content-note">직접 만든 데모 퍼즐</small></aside>
        <Board key={`${problem.id}-${resetKey}`} renderer="svg" problem={problem} placements={session.placements} onPlacementChange={changePlacement} />
        {showHint && <aside className="hint-card"><button className="hint-dismiss" type="button" onClick={() => setShowHint(false)} aria-label="조작 안내 닫기">닫기</button><span className="hint-dot"/><p><strong>조각을 끌어 빈칸에 놓아 보세요.</strong><br/>회전 버튼으로 돌릴 수 있어요. 여러 번 바꿔도 괜찮아요.</p><small>{problem.pieces.length}개 조각 · 5×5 보드</small></aside>}
      </div>
      <div className="answer-row">
        <button className="secondary-button" onClick={restart}>↺ 다시 하기</button>
        <div className={`answer-message ${session.assessment}`} aria-live="polite">{session.assessment === 'incomplete' ? '아직 빈칸이 있어요. 계속 놓아 보세요.' : session.assessment === 'incorrect' ? '거의 다 왔어요. 조각을 바꿔 다시 해볼까요?' : session.assessment === 'correct' ? <span className="success-message"><span aria-hidden="true">✦</span> 참 잘했어요! 길을 찾았어요.</span> : '조각을 연결한 뒤 완성을 확인해요.'}</div>
        <button className="primary-button" onClick={checkAnswer} disabled={session.assessment === 'correct'}>완성 확인 <span>✓</span></button>
        {session.assessment === 'correct' && <button className="next-button" onClick={nextProblem}>{problemIndex === catalog.length - 1 ? '모두 풀었어요' : '다음 퍼즐'} <span>→</span></button>}
      </div>
    </section>}

    {session.screen === 'complete' && <section className="complete-card">
      <span className="complete-star">✦</span><span className="eyebrow">ALL DONE</span><h2>세 가지 퍼즐을 모두 풀었어요!</h2><p>조각을 움직이고 돌려 길을 찾았어요.</p>
      <button className="primary-button" onClick={openList}>퍼즐 목록으로 <span>→</span></button>
    </section>}

    <footer><span>5×5 조작 퍼즐 데모</span><span>태블릿 터치 · 마우스 지원</span></footer>
  </main>;
}

export default App;
