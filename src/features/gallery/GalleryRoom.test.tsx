import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import GalleryRoom from './GalleryRoom';

beforeEach(() => {
  const prototype = HTMLDialogElement.prototype;
  const canvas = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(null);
  const needsDialog = typeof prototype.showModal !== 'function';
  const needsClose = typeof prototype.close !== 'function';
  if (needsDialog) {
    Object.defineProperty(prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    });
  }
  if (needsClose) {
    Object.defineProperty(prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false;
      },
    });
  }
  return () => {
    canvas.mockRestore();
    if (needsClose) Reflect.deleteProperty(prototype, 'close');
    if (needsDialog) Reflect.deleteProperty(prototype, 'showModal');
  };
});

function walkWithKeyboard(key: string, steps: number) {
  for (let step = 0; step < steps; step++) {
    fireEvent.keyDown(document.body, { key });
    fireEvent.keyUp(document.body, { key });
  }
}

function enterThaulowRoom() {
  walkWithKeyboard('ArrowRight', 10);
  walkWithKeyboard('ArrowUp', 13);
}

test('walks up to an artwork with the keyboard and opens its detail', async () => {
  render(<GalleryRoom />);
  expect(screen.getByRole('status')).toHaveTextContent('공용 복도');
  expect(screen.getByRole('button', { name: '작품 보기' })).toBeDisabled();

  enterThaulowRoom();
  walkWithKeyboard('ArrowUp', 21);

  expect(document.body).toHaveFocus();
  expect(screen.getByRole('status')).toHaveTextContent('프리츠 타울로실');
  expect(screen.getByRole('button', { name: '작품 보기' })).toBeEnabled();
  fireEvent.keyDown(document.body, { key: 'Enter' });

  const dialog = await screen.findByRole('dialog', {
    name: '물방앗간',
  });
  expect(within(dialog).getByText('프리츠 타울로 · 1892')).toBeVisible();
});

test('moves the transition from the wall image to the dialog and back on Escape', async () => {
  const snapshots: string[][] = [];
  const original = Object.getOwnPropertyDescriptor(
    document,
    'startViewTransition'
  );

  function capture() {
    const images = document.querySelectorAll('img[data-artwork-transition]');
    return Array.from(images, (image) =>
      image.closest('dialog')?.open ? 'dialog' : 'wall'
    );
  }

  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (update: ViewTransitionUpdateCallback) => {
      const before = capture();
      const done = Promise.resolve().then(async () => {
        await update();
        snapshots.push([...before, ...capture()]);
      });
      return { ready: done, finished: done };
    },
  });

  try {
    render(<GalleryRoom />);
    enterThaulowRoom();
    walkWithKeyboard('ArrowUp', 21);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '작품 보기' }));
    });
    const detail = screen.getByRole('dialog', { name: '물방앗간' });
    expect(detail).toHaveAttribute('open');

    await act(async () => {
      fireEvent(detail, new Event('cancel', { cancelable: true }));
    });
    expect(detail).not.toHaveAttribute('open');
    expect(snapshots).toEqual([
      ['wall', 'dialog'],
      ['dialog', 'wall'],
    ]);
  } finally {
    if (original)
      Object.defineProperty(document, 'startViewTransition', original);
    else Reflect.deleteProperty(document, 'startViewTransition');
  }
});

test('walking inside a room does not reset the artwork image sources', () => {
  render(<GalleryRoom />);
  enterThaulowRoom();
  const room = screen.getByRole('group', { name: /^전시장/ });
  expect(room.querySelectorAll('img')).toHaveLength(3);

  const observer = new MutationObserver(() => {});
  observer.observe(room, {
    subtree: true,
    attributes: true,
    attributeFilter: ['src'],
  });

  try {
    walkWithKeyboard('ArrowUp', 21);
    walkWithKeyboard('ArrowLeft', 5);
    expect(observer.takeRecords()).toHaveLength(0);
  } finally {
    observer.disconnect();
  }
});

test('walks with the direction pad and tries chat and call controls', async () => {
  render(<GalleryRoom />);
  const up = screen.getByRole('button', { name: '위로 이동' });
  const right = screen.getByRole('button', { name: '오른쪽으로 이동' });
  for (let step = 0; step < 10; step++) fireEvent.click(right);
  for (let step = 0; step < 34; step++) fireEvent.click(up);
  fireEvent.click(screen.getByRole('button', { name: '작품 보기' }));
  const dialog = await screen.findByRole('dialog', {
    name: '물방앗간',
  });
  const panel = within(dialog);
  fireEvent.click(panel.getByRole('button', { name: '작품 대화방 입장' }));
  expect(panel.getByText(/가상 관람객 민준/)).toBeVisible();

  fireEvent.change(panel.getByRole('textbox', { name: '감상 메시지' }), {
    target: { value: '물결의 색이 인상적이에요.' },
  });
  fireEvent.click(panel.getByRole('button', { name: '보내기' }));
  expect(
    within(panel.getByRole('log')).getByText('물결의 색이 인상적이에요.')
  ).toBeVisible();

  fireEvent.click(panel.getByRole('button', { name: '음성·영상 입장 체험' }));
  fireEvent.click(panel.getByRole('button', { name: '마이크 꺼짐' }));
  expect(panel.getByRole('button', { name: '마이크 켜짐' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
});

test('holding the touch direction pad moves continuously and releasing it stops', () => {
  const callbacks = new Map<number, FrameRequestCallback>();
  let id = 0;
  const requestFrame = vi
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => {
      callbacks.set(++id, callback);
      return id;
    });
  const cancelFrame = vi
    .spyOn(window, 'cancelAnimationFrame')
    .mockImplementation((frameId) => {
      callbacks.delete(frameId);
    });

  try {
    render(<GalleryRoom />);
    enterThaulowRoom();
    const up = screen.getByRole('button', { name: '위로 이동' });
    Object.defineProperty(up, 'setPointerCapture', { value: vi.fn() });
    const started = performance.now();
    fireEvent.pointerDown(up, {
      button: 0,
      pointerId: 1,
      pointerType: 'touch',
    });

    act(() => {
      for (let frame = 1; frame <= 68; frame++) {
        const pending = [...callbacks.values()];
        callbacks.clear();
        pending.forEach((callback) => callback(started + frame * 16));
      }
    });

    expect(screen.getByRole('button', { name: '작품 보기' })).toBeEnabled();
    fireEvent.pointerUp(up, { pointerId: 1, pointerType: 'touch' });
    expect(callbacks.size).toBe(0);
  } finally {
    requestFrame.mockRestore();
    cancelFrame.mockRestore();
  }
});
