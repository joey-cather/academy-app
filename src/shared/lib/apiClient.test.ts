import { AxiosError, CanceledError } from 'axios';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { server } from '@/src/mocks/server';
import { ApiError, apiGet, apiPost } from './apiClient';
import { axiosInstance } from './axios';

const endpoint = '/api/test';

describe.each([
  { method: 'GET', send: () => apiGet('/test') },
  { method: 'POST', send: () => apiPost('/test', { id: 1 }) },
])('$method 오류 처리', ({ send }) => {
  it('서버 메시지와 실제 HTTP 상태 코드를 보존한다', async () => {
    server.use(
      http.all(endpoint, () =>
        HttpResponse.json(
          { message: '접근할 수 없습니다.', statusCode: 500 },
          { status: 403 }
        )
      )
    );

    const result = send();
    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({
      message: '접근할 수 없습니다.',
      statusCode: 403,
    });
  });

  it('오류 응답 본문이 비어 있으면 상태 코드로 안내한다', async () => {
    server.use(
      http.all(endpoint, () => new HttpResponse(null, { status: 502 }))
    );

    await expect(send()).rejects.toMatchObject({
      message: 'API Error: 502',
      statusCode: 502,
    });
  });

  it('서버 메시지가 문자열이 아니면 상태 코드로 안내한다', async () => {
    server.use(
      http.all(endpoint, () =>
        HttpResponse.json({ message: { detail: 'invalid' } }, { status: 400 })
      )
    );

    await expect(send()).rejects.toMatchObject({
      message: 'API Error: 400',
      statusCode: 400,
    });
  });

  it('네트워크 오류에는 HTTP 상태 코드를 부여하지 않는다', async () => {
    server.use(http.all(endpoint, () => HttpResponse.error()));

    await expect(send()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Network error',
      statusCode: undefined,
    });
  });
});

describe('요청 중 발생한 기타 오류', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    new CanceledError('취소'),
    new AxiosError('잘못된 설정', 'ERR_BAD_OPTION'),
    new TypeError('잘못된 입력'),
  ])('%s 오류는 네트워크 오류로 변환하지 않는다', async (error) => {
    vi.spyOn(axiosInstance, 'request').mockRejectedValueOnce(error);

    await expect(apiGet('/test')).rejects.toBe(error);
  });
});
