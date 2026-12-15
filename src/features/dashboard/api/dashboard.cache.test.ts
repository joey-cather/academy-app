import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { authKeys } from '@/src/features/auth/api/auth.keys';
import { users } from '@/src/mocks/data/users';
import { queryClient } from '@/src/shared/api/queryClient';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { TestProviders } from '@/src/test/renderWithProviders';
import { dashboardKeys } from './dashboard.keys';
import {
  useCancelEnrollmentMutation,
  useUpdateProfileMutation,
} from './dashboard.mutations';
import {
  useDashboardQuery,
  useSortedEnrollmentsQuery,
} from './dashboard.queries';

it('최신순으로 표시해도 기본 조회 결과와 캐시에는 서버 순서가 유지된다', async () => {
  useAuthStore.getState().setAccessToken('valid-access-token-1');
  const { result } = renderHook(
    () => ({
      original: useDashboardQuery(1).data,
      sorted: useSortedEnrollmentsQuery(1).data,
    }),
    { wrapper: TestProviders }
  );

  await waitFor(() => expect(result.current.sorted).toHaveLength(2));
  expect(result.current.sorted?.map((item) => item.id)).toEqual([2, 1]);
  expect(result.current.original?.map((item) => item.id)).toEqual([1, 2]);
  expect(queryClient.getQueryData(dashboardKeys.byUser(1))).toBe(
    result.current.original
  );
});

it('수강 취소 후 해당 사용자의 대시보드 캐시만 무효화한다', async () => {
  useAuthStore.getState().setAccessToken('valid-access-token-5');
  const ownKey = dashboardKeys.byUser(5);
  const otherKey = dashboardKeys.byUser(1);
  queryClient.setQueryData(ownKey, []);
  queryClient.setQueryData(otherKey, []);
  const { result } = renderHook(useCancelEnrollmentMutation, {
    wrapper: TestProviders,
  });

  await act(async () => {
    await result.current.mutateAsync({ id: 10, userId: 5 });
  });

  expect(queryClient.getQueryState(ownKey)?.isInvalidated).toBe(true);
  expect(queryClient.getQueryState(otherKey)?.isInvalidated).toBe(false);
});

it('이전 사용자 프로필 수정 결과가 다른 사용자의 캐시를 덮어쓰지 않는다', async () => {
  const [previous, current] = users;
  useAuthStore.getState().setAccessToken(`valid-access-token-${previous.id}`);
  const { result } = renderHook(useUpdateProfileMutation, {
    wrapper: TestProviders,
  });

  await act(async () => {
    const update = result.current.mutateAsync({
      id: previous.id,
      email: previous.email,
      name: '수정된 이름',
      password: 'abc123',
    });
    queryClient.setQueryData(authKeys.me, current);
    await update;
  });

  expect(queryClient.getQueryData(authKeys.me)).toEqual(current);
});
