import { ApiError } from '../lib/apiClient';

const minute = 60_000;

function retryQuery(failureCount: number, error: Error) {
  if (failureCount >= 1 || !(error instanceof ApiError)) return false;

  const { statusCode } = error;
  return statusCode === undefined || [500, 502, 503, 504].includes(statusCode);
}

export const queryPolicy = {
  // 사용자 정보와 수강 후기는 기본 정책을 사용한다.
  defaults: {
    staleTime: minute,
    gcTime: 5 * minute,
    refetchOnWindowFocus: true,
    retry: retryQuery,
  },
  // 주요 강좌, 강의 정보, 커리큘럼, 강사 목록
  catalog: {
    staleTime: 5 * minute,
    gcTime: 10 * minute,
    refetchOnWindowFocus: false,
  },
  // 검색 조건마다 캐시가 생성되며, 탭 복귀 시 누적된 페이지의 재조회를 피한다.
  courseList: {
    gcTime: 2 * minute,
    refetchOnWindowFocus: false,
  },
  dashboard: {
    staleTime: 30_000,
  },
} as const;
