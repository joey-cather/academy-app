import { apiGet, apiPost } from '@/src/shared/lib/apiClient';
import type { PaginatedResponse } from '@/src/shared/types/type';
import type {
  Course,
  CourseWithInstructor,
  CreateEnrollmentRequest,
  CreateEnrollmentResponse,
  CurriculumItem,
  GetCoursesParams,
  Review,
} from '../types/type';

export const getMajorCourses = async (): Promise<CourseWithInstructor[]> => {
  const response = await apiGet<CourseWithInstructor[]>('/courses/major');
  return response.data;
};

export const getPaginatedCourses = async (
  params: GetCoursesParams
): Promise<PaginatedResponse<Course>> => {
  const response = await apiGet<PaginatedResponse<Course>>('/courses', params);
  return response.data;
};

export const getCourse = async (courseId: string): Promise<Course> => {
  const response = await apiGet<Course>(`/courses/${courseId}`);
  return response.data;
};

export const getCurriculum = async (
  courseId: string
): Promise<CurriculumItem[]> => {
  const response = await apiGet<CurriculumItem[]>(
    `/courses/${courseId}/curriculum`
  );
  return response.data;
};

export const getReviews = async (courseId: string): Promise<Review[]> => {
  const response = await apiGet<Review[]>(`/courses/${courseId}/reviews`);
  return response.data;
};

export const createEnrollment = async (
  data: CreateEnrollmentRequest
): Promise<CreateEnrollmentResponse> => {
  const response = await apiPost<
    CreateEnrollmentResponse,
    CreateEnrollmentRequest
  >('/courses/create/enrollment', data);
  return response.data;
};
