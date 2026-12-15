import { MutationObserver, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../lib/apiClient';
import { createQueryClient } from './queryClient';
import { queryPolicy } from './queryPolicy';

// 공통 테스트 환경에서는 재시도를 끄므로 실제 앱 설정으로 별도 클라이언트를 만든다.
const client = createQueryClient();
const queryKey = ['test'];

afterEach(() => {
  client.clear();
  vi.useRealTimers();
});

describe('요청 재시도', () => {
  it('데이터 변경 요청은 서버 오류가 발생해도 자동 재시도하지 않는다', async () => {
    const error = new ApiError('서버 오류', 503);
    const mutationFn = vi.fn().mockRejectedValue(error);
    const mutation = new MutationObserver(client, {
      mutationFn,
      retryDelay: 0,
    });

    await expect(mutation.mutate(undefined)).rejects.toBe(error);
    expect(mutationFn).toHaveBeenCalledOnce();
  });

  it.each([
    new ApiError('Network error'),
    new ApiError('서버 오류', 500),
    new ApiError('서비스 점검 중', 503),
  ])('%s 발생 시 한 번만 재시도한다', async (error) => {
    const queryFn = vi.fn().mockRejectedValue(error);
    await expect(
      client.fetchQuery({ queryKey, queryFn, retryDelay: 0 })
    ).rejects.toBe(error);
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it.each([
    new ApiError('인증 필요', 401),
    new ApiError('존재하지 않는 강의', 404),
    new ApiError('요청 한도 초과', 429),
    new TypeError('잘못된 입력'),
  ])('%s 발생 시 재시도하지 않는다', async (error) => {
    const queryFn = vi.fn().mockRejectedValue(error);
    await expect(
      client.fetchQuery({ queryKey, queryFn, retryDelay: 0 })
    ).rejects.toBe(error);
    expect(queryFn).toHaveBeenCalledOnce();
  });
});

describe('캐시 재사용과 정리', () => {
  it.each([
    { name: '사용자 정보와 후기', policy: {}, staleTime: 60_000 },
    { name: '강의 검색', policy: queryPolicy.courseList, staleTime: 60_000 },
    {
      name: '강의와 강사 정보',
      policy: queryPolicy.catalog,
      staleTime: 300_000,
    },
  ])(
    '$name 조회는 유효 시간 안에 캐시를 재사용한다',
    async ({ policy, staleTime }) => {
      vi.useFakeTimers();
      const queryFn = vi.fn(async () => 'data');
      const options = { queryKey, queryFn, ...policy };
      await client.fetchQuery(options);

      await vi.advanceTimersByTimeAsync(staleTime - 1);
      await client.fetchQuery(options);
      expect(queryFn).toHaveBeenCalledOnce();

      await vi.advanceTimersByTimeAsync(1);
      await client.fetchQuery(options);
      expect(queryFn).toHaveBeenCalledTimes(2);
    }
  );

  it('탭 복귀 시 갱신 시점이 지난 대시보드만 다시 조회한다', async () => {
    vi.useFakeTimers();
    const queryFn = vi.fn(async () => 'data');
    const stop = new QueryObserver(client, {
      queryKey,
      queryFn,
      ...queryPolicy.dashboard,
    }).subscribe(() => {});
    await vi.advanceTimersByTimeAsync(29_000);
    client.getQueryCache().onFocus();
    expect(queryFn).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(2_000);
    client.getQueryCache().onFocus();
    expect(queryFn).toHaveBeenCalledTimes(2);
    stop();
  });

  it.each([
    { name: '강의 검색', policy: queryPolicy.courseList, gcTime: 120_000 },
    { name: '강의와 강사 정보', policy: queryPolicy.catalog, gcTime: 600_000 },
  ])(
    '$name 캐시는 탭 복귀 시 재조회하지 않고 미사용 시간이 지나면 제거한다',
    async ({ policy, gcTime }) => {
      vi.useFakeTimers();
      const queryFn = vi.fn(async () => 'data');
      const stop = new QueryObserver(client, {
        queryKey,
        queryFn,
        ...policy,
      }).subscribe(() => {});

      await vi.advanceTimersByTimeAsync(6 * 60_000);
      client.getQueryCache().onFocus();
      expect(queryFn).toHaveBeenCalledOnce();

      stop();
      await vi.advanceTimersByTimeAsync(gcTime - 1);
      expect(client.getQueryData(queryKey)).toBe('data');
      await vi.advanceTimersByTimeAsync(1);
      expect(client.getQueryData(queryKey)).toBeUndefined();
    }
  );
});
