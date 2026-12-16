'use client';

import {
  useCourseQuery,
  useCurriculumQuery,
  useReviewsQuery,
} from '../api/course.queries';
import { useCallback, useEffect } from 'react';
import Link from 'next/link';
import CourseInformation from './CourseInformation';
import CurriculumList from './CurriculumList';
import ReviewsList from './ReviewsList';
import { useCreateEnrollmentMutation } from '../api/course.mutations';
import { useNotification } from '@/src/shared/providers/NotificationProvider';
import { useMeQuery } from '../../auth/api/auth.queries';
import { ApiError } from '@/src/shared/lib/apiClient';
import StatusMessage from '@/src/shared/components/StatusMessage';
import type { Course } from '../types/type';

const CourseDetailPage = ({
  courseId,
  initialCourse,
}: {
  courseId: string;
  initialCourse?: Course;
}) => {
  const { data: me } = useMeQuery();

  const {
    data: courseDetail,
    isLoading: isCourseLoading,
    isError: isCourseError,
    error: courseError,
  } = useCourseQuery(courseId, initialCourse);

  const {
    data: curriculum = [],
    isLoading: isCurriculumLoading,
    isError: isCurriculumError,
  } = useCurriculumQuery(courseId);

  const {
    data: reviews = [],
    isLoading: isReviewsLoading,
    isError: isReviewsError,
  } = useReviewsQuery(courseId);

  const { notify } = useNotification();

  const { mutateAsync } = useCreateEnrollmentMutation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleRegisterEnrollment = useCallback(
    (userId: number) => {
      notify({
        type: 'confirm',
        message: '수강을 신청하시겠습니까?',
        onConfirm: async () => {
          try {
            const response = await mutateAsync({
              userId,
              courseId: Number(courseId),
            });

            notify({
              type: 'alert',
              message: response.message ?? '',
            });
          } catch (error) {
            if (error instanceof Error) {
              notify({
                type: 'alert',
                message: error.message,
              });
            }
          }
        },
      });
    },
    [notify, mutateAsync, courseId]
  );

  if (courseError instanceof ApiError && courseError.statusCode === 404)
    return (
      <div className="mt-8 text-center">
        <p className="text-zinc-700 dark:text-zinc-300">
          강좌를 찾을 수 없습니다.
        </p>
        <Link href="/courses" className="mt-4 inline-block underline">
          강좌 목록으로 돌아가기
        </Link>
      </div>
    );

  if (isCourseLoading)
    return <StatusMessage kind="loading">로딩 중...</StatusMessage>;
  if (isCourseError)
    return (
      <StatusMessage kind="error">
        강좌 정보를 불러올 수 없습니다.
      </StatusMessage>
    );

  if (!courseDetail) {
    return (
      <StatusMessage kind="empty">
        데이터가 없습니다. 다시 시도해 주세요.
      </StatusMessage>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl px-4 py-8">
      <div className="mb-6">
        <Link
          href="/courses"
          className="inline-flex items-center rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600 dark:hover:text-white"
        >
          &larr; 강좌 목록으로 돌아가기
        </Link>
      </div>

      {/* 강좌 제목 */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="min-w-0 break-words text-3xl font-extrabold text-zinc-900 sm:text-4xl dark:text-zinc-100">
          {courseDetail.title}
        </h1>
        {me && (
          <button
            onClick={() => handleRegisterEnrollment(me.id)}
            className="self-start rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 sm:shrink-0 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            수강 신청
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <CourseInformation courseDetail={courseDetail} />

        <div className="min-w-0 lg:col-span-2">
          {/* 커리큘럼 */}
          {isCurriculumLoading ? (
            <StatusMessage kind="loading">커리큘럼 로딩 중...</StatusMessage>
          ) : isCurriculumError ? (
            <StatusMessage kind="error">
              커리큘럼을 불러올 수 없습니다.
            </StatusMessage>
          ) : (
            <CurriculumList curriculum={curriculum} />
          )}

          {/* 수강 후기 */}
          {isReviewsLoading ? (
            <StatusMessage kind="loading">수강 후기 로딩 중...</StatusMessage>
          ) : isReviewsError ? (
            <StatusMessage kind="error">
              수강 후기를 불러올 수 없습니다.
            </StatusMessage>
          ) : (
            <ReviewsList reviews={reviews} />
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseDetailPage;
