import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { courses } from '@/src/mocks/data/courses';
import { server } from '@/src/mocks/server';
import { renderWithProviders } from '@/src/test/renderWithProviders';
import CoursesPage from './CoursesPage';

const router = { push: vi.fn<(href: string) => void>() };
let currentUrl: URL;

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => currentUrl.searchParams,
}));

function renderCourses(search = '') {
  currentUrl = new URL('/courses' + search, window.location.origin);
  const { rerender } = renderWithProviders(<CoursesPage />);

  // Next.js가 URL 변경 후 새 검색 조건으로 페이지를 렌더링하는 동작을 재현한다.
  router.push.mockImplementation((href) => {
    currentUrl = new URL(href, currentUrl);
    rerender(<CoursesPage />);
  });

  return screen.getByPlaceholderText('강좌 이름 검색');
}

async function expectCourseCount(count: number) {
  expect(
    await screen.findByText(`${count}개의 강좌가 검색되었습니다.`)
  ).toBeVisible();
}

describe('강의 목록과 검색', () => {
  beforeEach(() => {
    vi.stubGlobal('scrollTo', vi.fn());
  });

  afterEach(() => {
    router.push.mockReset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.documentElement.scrollTop = 0;
  });

  it('조회 중 안내를 표시한 뒤 전체 건수와 강의별 상세 링크를 보여준다', async () => {
    renderCourses();
    expect(screen.getByText('로딩 중...')).toBeVisible();

    await expectCourseCount(courses.length);
    expect(screen.queryByText('로딩 중...')).not.toBeInTheDocument();
    for (const course of courses) {
      const title = screen.getByRole('heading', { name: course.title });
      expect(title.closest('a')).toHaveAttribute(
        'href',
        `/courses/${course.id}`
      );
    }
    expect(screen.getByRole('img', { name: courses[0].title })).toHaveAttribute(
      'fetchpriority',
      'high'
    );
    expect(screen.getByRole('img', { name: courses[1].title })).toHaveAttribute(
      'loading',
      'lazy'
    );
  });

  it('URL의 검색어를 복원하고 영문 대소문자를 구분하지 않는다', async () => {
    const input = renderCourses('?keyword=rEaCt');
    expect(input).toHaveValue('rEaCt');
    expect(screen.getByRole('textbox', { name: '강좌 검색' })).toBe(input);

    await expectCourseCount(1);
    expect(screen.getByRole('heading', { name: 'React 심화' })).toBeVisible();
  });

  it('URL 검색어가 바뀌면 검색창도 해당 값으로 갱신한다', async () => {
    const input = renderCourses('?keyword=React');
    await expectCourseCount(1);

    act(() => router.push('/courses?keyword=수학'));

    expect(input).toHaveValue('수학');
    expect(
      await screen.findByRole('heading', { name: '기초 수학 개념' })
    ).toBeVisible();
  });

  it('카테고리 변경과 전체 선택 시 검색어를 유지한다', async () => {
    renderCourses('?keyword=기초');
    await expectCourseCount(4);

    fireEvent.click(screen.getByRole('button', { name: 'coding' }));
    await expectCourseCount(1);
    expect(screen.getByRole('button', { name: 'coding' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(currentUrl.pathname).toBe('/courses');
    expect(currentUrl.searchParams.get('keyword')).toBe('기초');
    expect(currentUrl.searchParams.get('category')).toBe('coding');
    expect(
      screen.getByRole('heading', { name: 'JavaScript 기초' })
    ).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: '전체' }));
    await expectCourseCount(4);
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(currentUrl.searchParams.has('category')).toBe(false);
    expect(currentUrl.searchParams.get('keyword')).toBe('기초');
  });

  it('검색 결과가 없을 때 검색어를 지우면 선택한 카테고리 목록으로 돌아간다', async () => {
    const input = renderCourses('?category=coding');
    await expectCourseCount(3);

    fireEvent.change(input, { target: { value: '영어' } });
    expect(await screen.findByText('검색 결과가 없습니다.')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(
      '검색 결과가 없습니다.'
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    fireEvent.change(input, { target: { value: '' } });
    await expectCourseCount(3);
    expect(currentUrl.searchParams.has('keyword')).toBe(false);
    expect(currentUrl.searchParams.get('category')).toBe('coding');
  });

  it('빠르게 이어지는 입력은 마지막 검색어로 한 번만 이동한다', async () => {
    const input = renderCourses();
    await expectCourseCount(courses.length);

    fireEvent.change(input, { target: { value: 'R' } });
    fireEvent.change(input, { target: { value: 'Re' } });
    fireEvent.change(input, { target: { value: 'React' } });

    expect(input).toHaveValue('React');
    expect(router.push).not.toHaveBeenCalled();
    await waitFor(() => expect(router.push).toHaveBeenCalledOnce());
    expect(currentUrl.searchParams.get('keyword')).toBe('React');
    await expectCourseCount(1);
  });

  it('검색 대기 중 바뀐 카테고리를 최종 검색 URL에 유지한다', async () => {
    const input = renderCourses();
    await expectCourseCount(courses.length);

    fireEvent.change(input, { target: { value: 'React' } });
    fireEvent.click(screen.getByRole('button', { name: 'coding' }));

    await waitFor(() => expect(router.push).toHaveBeenCalledTimes(2));
    expect(currentUrl.searchParams.get('keyword')).toBe('React');
    expect(currentUrl.searchParams.get('category')).toBe('coding');
    await expectCourseCount(1);
  });

  it('한글 조합 중에는 검색을 보류하고 조합이 끝나면 한 번만 검색한다', async () => {
    const input = renderCourses();
    await expectCourseCount(courses.length);

    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: '수ㅎ' } });
    fireEvent.change(input, { target: { value: '수학' } });
    expect(input).toHaveValue('수학');
    expect(router.push).not.toHaveBeenCalled();

    fireEvent.compositionEnd(input);
    expect(router.push).not.toHaveBeenCalled();
    await waitFor(() => expect(router.push).toHaveBeenCalledOnce());
    expect(currentUrl.searchParams.get('keyword')).toBe('수학');
    await expectCourseCount(1);
    expect(
      screen.getByRole('heading', { name: '기초 수학 개념' })
    ).toBeVisible();
  });

  it('조회 실패 시 빈 검색 결과와 구분되는 오류 안내를 표시한다', async () => {
    server.use(
      http.get('/api/courses', () => new HttpResponse(null, { status: 503 }))
    );
    renderCourses();

    expect(await screen.findByText('강좌를 불러올 수 없습니다.')).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent(
      '강좌를 불러올 수 없습니다.'
    );
    expect(screen.queryByText('검색 결과가 없습니다.')).not.toBeInTheDocument();
  });

  it('하단에 도달하면 같은 검색 조건으로 다음 페이지를 한 번만 추가한다', async () => {
    const items = Array.from({ length: 21 }, (_, index) => ({
      ...courses[0],
      id: index + 1,
      title: `코딩 강의 ${index + 1}`,
    }));
    const requests: URLSearchParams[] = [];
    const pending = Promise.withResolvers<void>();
    server.use(
      http.get('/api/courses', async ({ request }) => {
        const { searchParams } = new URL(request.url);
        requests.push(searchParams);
        const page = Number(searchParams.get('page'));
        const pageSize = Number(searchParams.get('pageSize'));
        if (page === 2) await pending.promise;
        return HttpResponse.json({
          data: {
            page,
            pageSize,
            total: items.length,
            totalPages: Math.ceil(items.length / pageSize),
            items: items.slice((page - 1) * pageSize, page * pageSize),
          },
        });
      })
    );

    // jsdom은 레이아웃을 계산하지 않으므로 스크롤 가능한 높이를 지정한다.
    vi.spyOn(document.documentElement, 'offsetHeight', 'get').mockReturnValue(
      window.innerHeight + 500
    );
    renderCourses('?category=coding&keyword=코딩');
    await expectCourseCount(21);
    expect(screen.getAllByRole('link')).toHaveLength(20);
    await act(async () => {
      fireEvent.scroll(window);
    });
    expect(requests).toHaveLength(1);

    document.documentElement.scrollTop = 500;
    fireEvent.scroll(window);
    try {
      expect(await screen.findByText('강좌를 더 불러오는 중...')).toBeVisible();
      await act(async () => {
        fireEvent.scroll(window);
      });
    } finally {
      pending.resolve();
    }

    expect(
      await screen.findByRole('heading', { name: '코딩 강의 21' })
    ).toBeVisible();
    expect(screen.getAllByRole('link')).toHaveLength(21);
    expect(screen.getByRole('heading', { name: '코딩 강의 1' })).toBeVisible();
    expect(requests.map((params) => params.get('page'))).toEqual(['1', '2']);
    expect(requests[1].get('category')).toBe('coding');
    expect(requests[1].get('keyword')).toBe('코딩');
  });
});
