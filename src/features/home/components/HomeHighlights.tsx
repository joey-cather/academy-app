'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useMajorCoursesQuery } from '../../course/api/course.queries';
import { useMajorInstructorsQuery } from '../../instructor/api/instructor.queries';

export default function HomeHighlights() {
  const {
    data: coursesData,
    isLoading: isCoursesLoading,
    isError: isCoursesError,
  } = useMajorCoursesQuery();
  const {
    data: instructorsData,
    isLoading: isInstructorsLoading,
    isError: isInstructorsError,
  } = useMajorInstructorsQuery();

  const majorCourses = coursesData ?? [];
  const majorInstructors = instructorsData ?? [];

  return (
    <>
      <div className="max-w-5xl w-full mb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            주요 강좌
          </h2>
          <div className="flex justify-end mb-6">
            <Link
              href="/courses"
              className="text-sm font-medium text-gray-800 dark:text-gray-200 hover:text-gray-900 dark:hover:text-white bg-gray-100 dark:bg-zinc-700 rounded-lg px-4 py-2 inline-flex items-center transition-all duration-300 ease-in-out"
            >
              전체 보기 &rarr;
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {isCoursesLoading ? (
            <p className="text-center mt-8">로딩 중...</p>
          ) : isCoursesError ? (
            <p className="text-center mt-8 text-red-600">
              주요 강좌를 불러올 수 없습니다.
            </p>
          ) : majorCourses.length === 0 ? (
            <p className="text-center mt-8 text-zinc-500">
              등록된 강좌가 없습니다.
            </p>
          ) : (
            majorCourses.map((course) => (
              <div
                key={course.id}
                className="p-6 bg-white dark:bg-zinc-900 rounded-xl shadow text-center hover:shadow-lg transition"
              >
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                  {course.title}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-2">
                  강사: {course.instructor.name}
                </p>
                <p className="text-xs text-zinc-500">
                  {new Date(course.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="max-w-5xl w-full">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            강사진
          </h2>
          <div className="flex justify-end mb-6">
            <Link
              href="/instructors"
              className="text-sm font-medium text-gray-800 dark:text-gray-200 hover:text-gray-900 dark:hover:text-white bg-gray-100 dark:bg-zinc-700 rounded-lg px-4 py-2 inline-flex items-center transition-all duration-300 ease-in-out"
            >
              전체 보기 &rarr;
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {isInstructorsLoading ? (
            <p className="text-center mt-8">로딩 중...</p>
          ) : isInstructorsError ? (
            <p className="text-center mt-8 text-red-600">
              강사진을 불러올 수 없습니다.
            </p>
          ) : majorInstructors.length === 0 ? (
            <p className="text-center mt-8 text-zinc-500">
              등록된 강사가 없습니다.
            </p>
          ) : (
            majorInstructors.map((instructor) => (
              <div
                key={instructor.id}
                className="p-6 bg-white dark:bg-zinc-900 rounded-xl shadow text-center hover:shadow-lg transition"
              >
                {instructor.profileImage && (
                  <div className="relative w-16 h-16 mx-auto rounded-full mb-3 overflow-hidden">
                    <Image
                      src={instructor.profileImage}
                      alt={instructor.name}
                      fill
                      sizes="64px"
                      className=""
                      unoptimized={true} // SVG 안전하게 렌더링
                    />
                  </div>
                )}
                <h3 className="font-medium text-zinc-900 dark:text-zinc-100">
                  {instructor.name}
                </h3>
                <p className="text-xs text-zinc-500">{instructor.bio}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
