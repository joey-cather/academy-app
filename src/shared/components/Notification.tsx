import { useEffect, useId, useRef, type KeyboardEvent } from 'react';
import type { NotificationOptions } from '../providers/NotificationProvider';

interface Props extends NotificationOptions {
  onConfirm: () => void;
  onCancel: () => void;
}

const Notification = ({ type, message, onConfirm, onCancel }: Props) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const buttons = dialogRef.current?.querySelectorAll('button');
    buttons?.[type === 'confirm' ? 1 : 0]?.focus();

    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [type]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (type === 'confirm') onCancel();
      else onConfirm();
      return;
    }

    if (event.key !== 'Tab') return;
    const buttons = dialogRef.current?.querySelectorAll('button');
    if (!buttons?.length) return;

    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleKeyDown}
        className="w-11/12 max-w-md rounded-xl bg-white p-6 text-center text-zinc-900 shadow-md dark:bg-zinc-900 dark:text-zinc-100"
      >
        <h3 id={titleId} className="mb-3 text-lg font-semibold">
          {message}
        </h3>

        {type === 'confirm' ? (
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={onConfirm}
              className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300 dark:focus-visible:outline-zinc-100"
            >
              확인
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:border-zinc-600 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:focus-visible:outline-zinc-100"
            >
              취소
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300 dark:focus-visible:outline-zinc-100"
          >
            확인
          </button>
        )}
      </div>
    </div>
  );
};

export default Notification;
