import { useRef, useState, type MouseEvent } from 'react';
import pz01Url from './content/problems/pz01.json?url';
import pz02Url from './content/problems/pz02.json?url';
import pz03Url from './content/problems/pz03.json?url';
import { Board } from './Board';
import { ProgressDialog } from './ProgressDialog';
import { TrailBuddy } from './TrailBuddy';
import { useSoundEffects } from './audio/useSoundEffects';
import { loadProblem, ProblemLoadError } from './domain/loadProblem';
import { advanceAfterSuccess, assessSession, createPuzzleSession, resetPuzzleSession, placeWithAutoCheck } from './domain/gameSession';
import { evaluateSolution } from './domain/rules';
import type { Placement, ProblemDefinition, PuzzleSession } from './domain/problem';
import './App.css';

const catalog = [
  { id: 'PZ01', title: '길을 이어요', description: '흰 선을 이어 첫 번째 길을 만들어요', difficulty: '연결', color: '#84a783', url: pz01Url },
  { id: 'PZ02', title: '조각을 돌려요', description: '긴 조각을 돌려 길의 방향을 바꿔요', difficulty: '회전', color: '#e6aa61', url: pz02Url },
  { id: 'PZ03', title: '다른 길도 찾아요', description: '서로 다른 방법으로도 완성할 수 있어요', difficulty: '탐색', color: '#9b8ac1', url: pz03Url },
];
const emptySession = (): PuzzleSession => ({ screen: 'welcome', problemId: null, placements: {}, selectedPieceId: null, assessment: 'idle' });

function App() {
  const { sound, enabled: soundEnabled, toggle: toggleSound } = useSoundEffects();
  const [session, setSession] = useState<PuzzleSession>(emptySession);
  const [problem, setProblem] = useState<ProblemDefinition | null>(null);
  const [problemIndex, setProblemIndex] = useState(0);
  const [loadingIndex, setLoadingIndex] = useState<number | null>(null);
  const [loadMessage, setLoadMessage] = useState('');
  const [resetKey, setResetKey] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [answerHint, setAnswerHint] = useState('');
  const [hasTrayProgress, setHasTrayProgress] = useState(false);
  const [pendingAction, setPendingAction] = useState<'restart' | 'list' | null>(null);
  const requestId = useRef(0);
  const isPuzzle = session.screen === 'puzzle';
  const placedCount = Object.keys(session.placements).length;

  const selectProblem = async (index: number) => {
    void sound.play('select');
    const request = ++requestId.current;
    setLoadingIndex(index);
    setLoadMessage('');
    try {
      const next = await loadProblem(catalog[index]!.url);
      if (request !== requestId.current) return;
      setProblem(next);
      setProblemIndex(index);
      setSession(createPuzzleSession(next.id));
      setResetKey((key) => key + 1);
      setShowHint(false);
      setHasTrayProgress(false);
    } catch (error) {
      if (request !== requestId.current) return;
      setProblem(null);
      setSession({ ...emptySession(), screen: 'problem-list' });
      setLoadMessage(error instanceof ProblemLoadError ? error.message : '문제를 열 수 없어요. 목록에서 다시 골라 주세요.');
    } finally {
      if (request === requestId.current) setLoadingIndex(null);
    }
  };
  const openList = () => {
    void sound.play('select');
    requestId.current++;
    setLoadingIndex(null);
    setProblem(null);
    setLoadMessage('');
    setSession({ ...emptySession(), screen: 'problem-list' });
  };
  const openWelcome = () => {
    void sound.play('select');
    requestId.current++;
    setLoadingIndex(null);
    setProblem(null);
    setLoadMessage('');
    setSession(emptySession());
  };
  const requestList = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.focus({ preventScroll: true });
    if (isPuzzle && session.assessment !== 'correct' && (placedCount > 0 || hasTrayProgress)) setPendingAction('list');
    else openList();
  };
  const requestRestart = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.focus({ preventScroll: true });
    if (placedCount > 0 || hasTrayProgress) setPendingAction('restart');
    else restart();
  };
  const confirmAction = () => {
    const action = pendingAction;
    setPendingAction(null);
    if (action === 'restart') restart();
    else if (action === 'list') openList();
  };
  const checkAnswer = () => {
    if (!problem) return;
    const result = evaluateSolution(problem, Object.values(session.placements));
    setSession((current) => assessSession(current, problem));
    void sound.play(result.status === 'correct' ? 'success' : 'retry');
    if (result.status === 'correct') setCompletedIds((ids) => ids.includes(problem.id) ? ids : [...ids, problem.id]);
    if (result.status === 'incorrect') {
      const messages = {
        'path-not-connected': '흰 선이 끊긴 곳을 찾아 조각을 옮겨 보세요.',
        'checkpoint-missed': '별이 있는 칸도 지나가도록 길을 바꿔 보세요.',
        'piece-unused': '모든 조각이 길에 이어지도록 바꿔 보세요.',
        'open-port': '열린 길 끝을 다른 조각의 선과 이어 보세요.',
      };
      setAnswerHint(messages[result.reason]);
    }
  };
  const restart = () => {
    if (!problem) return;
    void sound.play('reset');
    setSession((current) => resetPuzzleSession(current, problem.id));
    setResetKey((key) => key + 1);
    setHasTrayProgress(false);
  };
  const nextProblem = () => {
    if (session.assessment !== 'correct' || loadingIndex !== null) return;
    const following = problemIndex + 1;
    if (following < catalog.length) void selectProblem(following);
    else if (completedIds.length === catalog.length) setSession((current) => advanceAfterSuccess(current, null));
    else openList();
  };
  const changePlacement = (id: string, placement: Placement | null) => {
    if (!problem) return false;
    // Editing the current board means staying here, even if the next puzzle is loading.
    if (loadingIndex !== null) {
      requestId.current++;
      setLoadingIndex(null);
    }
    const next = placeWithAutoCheck(session, problem, id, placement);
    setSession(next);
    const correct = next.assessment === 'correct';
    if (correct && session.assessment !== 'correct') {
      setCompletedIds((ids) => ids.includes(problem.id) ? ids : [...ids, problem.id]);
      void sound.play('success');
    }
    return correct;
  };
  const soundToggle = <button className="sound-toggle" type="button" onClick={toggleSound} aria-label="효과음" aria-pressed={soundEnabled} title={soundEnabled ? '소리 끄기' : '소리 켜기'}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9H8L13 5V19L8 15H4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>{soundEnabled ? <path d="M17 8Q22 12 17 16M16 11Q18 12 16 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/> : <path d="M17 9L22 15M22 9L17 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>}</svg></button>;

  return <main className={`demo-shell ${isPuzzle ? 'playing' : ''}`} onPointerUpCapture={sound.unlock} onKeyDownCapture={sound.unlock}>
    <div className="demo-banner"><span className="banner-mark" aria-hidden="true">✦</span>자체 제작 데모 · 실제 교구 규칙 반영 전</div>
    <header>
      <div className="header-tools"><span className="brand-wordmark"><TrailBuddy />THINKPLAY<span className="brand-spark" aria-hidden="true">✦</span></span>{soundToggle}</div>
      <h1>{isPuzzle ? '작은 조각, 이어지는 길' : '손끝으로 길을 만들어 봐요'}</h1>
      {!isPuzzle && <p>조각 위 흰 선을 이어 시작에서 끝까지 연결해요.</p>}
    </header>
    {loadingIndex !== null && <p className="loading-status" role="status">{catalog[loadingIndex]?.title} 퍼즐을 준비하고 있어요…</p>}

    {session.screen === 'welcome' && <section className="welcome-card">
      <div className="welcome-art" aria-hidden="true"><span className="art-flower">✿</span><TrailBuddy className="welcome-buddy"/><div className="toy-path"><i/><i/><i/><b>✦</b></div><span className="art-spark">✦</span></div>
      <span className="eyebrow">만져 보고, 바꿔 보고, 이어 보고</span>
      <h2>작은 조각으로 나만의 길을</h2>
      <p>조각을 고르고, 빈칸을 눌러 보세요.<br/>흰 선이 이어지면 길이 완성돼요.</p>
      <button className="primary-button" onClick={openList}>퍼즐 시작하기 <span aria-hidden="true">→</span></button>
      <small className="welcome-note">3개의 짧은 퍼즐 · 언제든 다시 시도할 수 있어요</small>
    </section>}

    {session.screen === 'problem-list' && <section className="list-section">
      <div className="section-heading"><div><span className="eyebrow">하나씩 이어 보아요</span><h2>어떤 퍼즐을 해볼까요?</h2></div><span className="progress-pill">{completedIds.length} / 3 완료</span></div>
      {loadMessage && <div className="load-alert" role="alert">{loadMessage}<button onClick={() => setLoadMessage('')}>닫기</button></div>}
      <div className="problem-grid">{catalog.map((item, index) => <button className="problem-card" key={item.id} onClick={() => void selectProblem(index)} disabled={loadingIndex !== null}>
        <span className="problem-number" style={{ backgroundColor: item.color }}>{String(index + 1).padStart(2, '0')}</span>
        <span className="problem-copy"><strong>{item.title}</strong><small>{item.description}</small><span className="problem-skill">{completedIds.includes(item.id) ? '✓ 풀었어요 · 다시 해보기' : item.difficulty}</span></span>
        <span className="card-arrow" aria-hidden="true">{loadingIndex === index ? '…' : '→'}</span>
      </button>)}</div>
      <button className="text-button" onClick={openWelcome}>처음 화면으로</button>
    </section>}

    {isPuzzle && problem && <section className="puzzle-section" aria-busy={loadingIndex !== null}>
      <div className="puzzle-topbar">
        <button className="back-button" onClick={requestList} aria-label="문제 목록으로">← <span>목록</span></button>
        <div className="puzzle-title"><span>퍼즐 {problemIndex + 1} / 3</span><strong>{problem.title}</strong></div>
        <span className="progress-pill">{placedCount} / {problem.pieces.length} 조각</span>
      </div>
      <div className="puzzle-layout">
        <aside className="prompt-card"><span className="card-icon" aria-hidden="true">↝</span><div className="goal-copy"><h2>이번에 만들 길</h2><p>{problem.instruction}</p>{problem.checkpoints.length > 0 && <p className="checkpoint-note">✦ 별이 있는 칸도 지나가요.</p>}</div><div className="prompt-actions">{soundToggle}<button className="help-toggle" type="button" onClick={() => setShowHint((show) => !show)} aria-expanded={showHint} aria-controls="puzzle-help">{showHint ? '안내 닫기' : '놀이 방법'} <span aria-hidden="true">?</span></button></div></aside>
        {showHint && <aside className="hint-card" id="puzzle-help"><span className="eyebrow">이렇게 해보세요</span><ol className="instruction-steps"><li><b>1</b><span><strong>조각 고르기</strong>아래 번호나 조각을 눌러요.</span></li><li><b>2</b><span><strong>빈칸에 놓기</strong>빈칸을 누르거나 조각을 끌어요.</span></li>{problem.pieces.some((piece) => piece.allowedRotations.length > 1) && <li><b>↻</b><span><strong>방향 바꾸기</strong>긴 조각을 고르고 돌려 보세요.</span></li>}<li><b>✓</b><span><strong>길 완성하기</strong>길이 이어지면 폭죽이 터져요.</span></li></ol><p className="retry-note">여러 번 바꿔도 괜찮아요.<br/>막히면 완성 확인을 눌러 보세요.</p></aside>}
        <div className="play-workspace">
          <Board key={`${problem.id}-${resetKey}`} renderer="svg" problem={problem} placements={session.placements} onPlacementChange={changePlacement} onSound={sound.play} celebrating={session.assessment === 'correct'} onTrayProgressChange={setHasTrayProgress} />
          <div className={`answer-panel ${session.assessment}`}>
            <div className="answer-message" role="status">{session.assessment === 'incomplete' ? `조각 ${problem.pieces.length - placedCount}개를 더 놓아 보세요. 모든 빈칸을 채울 필요는 없어요.` : session.assessment === 'incorrect' ? answerHint : session.assessment === 'correct' ? <span className="success-message"><span aria-hidden="true">✦</span> 길을 완성했어요!</span> : placedCount === problem.pieces.length ? '모든 조각을 놓았어요. 길이 이어지는지 확인해 볼까요?' : '흰 선이 서로 이어지도록 놓아 보세요.'}</div>
            <div className="answer-actions"><button className="secondary-button" onClick={requestRestart} disabled={loadingIndex !== null}>↺ 다시 하기</button>{session.assessment === 'correct' ? <button className="next-button" onClick={nextProblem} disabled={loadingIndex !== null}>{loadingIndex !== null ? '준비 중…' : problemIndex === catalog.length - 1 ? completedIds.length === catalog.length ? '모두 풀었어요' : '다른 퍼즐 고르기' : '다음 퍼즐'} <span aria-hidden="true">→</span></button> : <button className="primary-button" onClick={checkAnswer} disabled={loadingIndex !== null}>완성 확인 <span aria-hidden="true">✓</span></button>}</div>
          </div>
        </div>
      </div>
    </section>}

    {session.screen === 'complete' && <section className="complete-card"><span className="complete-star" aria-hidden="true">✦</span><span className="eyebrow">오늘의 길 만들기 완료</span><h2>세 가지 퍼즐을 모두 풀었어요!</h2><p>조각을 움직이고 돌려 서로 다른 길을 찾았어요.</p><button className="primary-button" onClick={openList}>퍼즐 목록으로 <span aria-hidden="true">→</span></button></section>}
    {pendingAction && <ProgressDialog action={pendingAction} onCancel={() => setPendingAction(null)} onConfirm={confirmAction} />}
    <footer><span>직접 만든 5×5 길 연결 퍼즐</span><span>눌러서 놓기 · 끌어서 놓기</span></footer>
  </main>;
}
export default App;
