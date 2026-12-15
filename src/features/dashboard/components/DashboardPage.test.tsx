import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { renderWithProviders } from '@/src/test/renderWithProviders';
import DashboardPage from './DashboardPage';

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

function renderDashboard(userId: number) {
  useAuthStore.getState().setAccessToken(`valid-access-token-${userId}`);
  renderWithProviders(<DashboardPage />);
}

function expectMetric(label: string, value: string) {
  const metric = screen.getByText(label).parentElement;
  if (!metric) throw new Error(`${label} 항목을 찾을 수 없습니다.`);
  expect(within(metric).getByText(value)).toBeVisible();
}

describe('대시보드', () => {
  it('비로그인 사용자는 안내를 확인한 뒤 로그인 화면으로 이동한다', async () => {
    renderWithProviders(<DashboardPage />);

    expect(await screen.findByText('로그인이 필요합니다.')).toBeVisible();
    expect(screen.getByText('먼저 로그인해 주세요.')).toBeVisible();
    expect(screen.queryByText('진도 요약')).not.toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(router.push).toHaveBeenCalledExactlyOnceWith('/login');
  });

  it('완료 강좌까지 평균에 포함하고 진행 중인 강좌만 따로 표시한다', async () => {
    // 5번 사용자는 JavaScript 기초를 완료했고 기초 과학 원리는 40% 진행했다.
    renderDashboard(5);
    expect(screen.getByText('로딩 중...')).toBeVisible();
    expect(await screen.findByText('최옥희님, 환영합니다!')).toBeVisible();
    await screen.findByRole('heading', { name: '진도 요약' });

    expectMetric('총 강좌', '2');
    expectMetric('진행 중', '1');
    expectMetric('완료', '1');
    expectMetric('평균 진도율', '70%');
    expect(screen.getByText('기초 과학 원리')).toBeVisible();
    expect(screen.getByText('40%')).toBeVisible();
    expect(screen.queryByText('JavaScript 기초')).not.toBeInTheDocument();
    expect(screen.getByText(/수강 완료 - JavaScript 기초/)).toBeVisible();
  });

  it('최근 활동에는 본인의 수강 내역을 최신순으로 표시한다', async () => {
    renderDashboard(1);

    const entries = await screen.findAllByRole('listitem');
    expect(entries).toHaveLength(2);
    expect(entries[0]).toHaveTextContent('수강 시작 - React 심화');
    expect(entries[1]).toHaveTextContent('수강 시작 - JavaScript 기초');
  });

  it('수강 내역이 없으면 평균 진도율을 0%로 표시하고 빈 목록을 안내한다', async () => {
    renderDashboard(6);

    expect(
      await screen.findByText('현재 수강 중인 강좌가 없습니다.')
    ).toBeVisible();
    expect(screen.getByText('최근 활동 내역이 없습니다.')).toBeVisible();
    expectMetric('총 강좌', '0');
    expectMetric('평균 진도율', '0%');
  });
});
