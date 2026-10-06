import { useEffect, useRef } from 'react';

type Props = { action: 'restart' | 'list'; onCancel: () => void; onConfirm: () => void };

export function ProgressDialog({ action, onCancel, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return <dialog className="progress-dialog" ref={dialog} aria-labelledby="progress-dialog-title" aria-describedby="progress-dialog-description" onCancel={(event) => { event.preventDefault(); onCancel(); }}>
    <h2 id="progress-dialog-title">{action === 'restart' ? '처음부터 다시 풀까요?' : '퍼즐 목록으로 갈까요?'}</h2>
    <p id="progress-dialog-description">지금 놓은 조각과 돌린 방향이 지워져요.<br/>계속 풀기를 누르면 그대로 남아요.</p>
    <div className="progress-dialog-actions"><button type="button" className="secondary-button" autoFocus onClick={onCancel}>계속 풀기</button><button type="button" className="primary-button" onClick={onConfirm}>{action === 'restart' ? '처음부터 풀기' : '목록으로 가기'}</button></div>
  </dialog>;
}
