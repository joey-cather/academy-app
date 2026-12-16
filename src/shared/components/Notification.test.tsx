import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import {
  NotificationProvider,
  useNotification,
} from '../providers/NotificationProvider';

function OpenNotification({
  type,
  onConfirm,
  onCancel,
}: {
  type: 'alert' | 'confirm';
  onConfirm: () => void;
  onCancel?: () => void;
}) {
  const { notify } = useNotification();
  return (
    <button
      type="button"
      onClick={() =>
        notify({ type, message: '계속할까요?', onConfirm, onCancel })
      }
    >
      알림 열기
    </button>
  );
}

it('확인 창은 취소 버튼에 초점을 두고 Tab을 내부에 가두며 닫힐 때 초점을 복원한다', () => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <NotificationProvider>
      <OpenNotification
        type="confirm"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    </NotificationProvider>
  );

  const opener = screen.getByRole('button', { name: '알림 열기' });
  opener.focus();
  fireEvent.click(opener);

  const dialog = screen.getByRole('dialog', { name: '계속할까요?' });
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  const confirm = within(dialog).getByRole('button', { name: '확인' });
  const cancel = within(dialog).getByRole('button', { name: '취소' });
  expect(cancel).toHaveFocus();

  fireEvent.keyDown(cancel, { key: 'Tab' });
  expect(confirm).toHaveFocus();
  fireEvent.keyDown(confirm, { key: 'Tab', shiftKey: true });
  expect(cancel).toHaveFocus();

  fireEvent.keyDown(cancel, { key: 'Escape' });
  expect(onCancel).toHaveBeenCalledOnce();
  expect(onConfirm).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
});

it('안내 창은 확인 버튼에 초점을 두고 Escape로 닫는다', () => {
  const onConfirm = vi.fn();
  render(
    <NotificationProvider>
      <OpenNotification type="alert" onConfirm={onConfirm} />
    </NotificationProvider>
  );

  const opener = screen.getByRole('button', { name: '알림 열기' });
  opener.focus();
  fireEvent.click(opener);

  const dialog = screen.getByRole('dialog', { name: '계속할까요?' });
  const confirm = within(dialog).getByRole('button', { name: '확인' });
  expect(confirm).toHaveFocus();
  fireEvent.keyDown(confirm, { key: 'Tab' });
  expect(confirm).toHaveFocus();

  fireEvent.keyDown(confirm, { key: 'Escape' });
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
});
