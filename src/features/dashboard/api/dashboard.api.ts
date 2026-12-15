import { apiGet, apiPost } from '@/src/shared/lib/apiClient';
import type {
  DashboardDeleteEnrollmentRequest,
  DashboardDeleteEnrollmentResponse,
  DashboardEnrollment,
  DashboardUpdateUserRequest,
  DashboardUpdateUserResponse,
} from '../types/type';

export const getDashboardData = async (): Promise<DashboardEnrollment[]> => {
  const response = await apiGet<DashboardEnrollment[]>('/dashboard');
  return response.data;
};

export const deleteEnrollment = async (
  data: DashboardDeleteEnrollmentRequest
): Promise<DashboardDeleteEnrollmentResponse> => {
  const response = await apiPost<
    DashboardDeleteEnrollmentResponse,
    DashboardDeleteEnrollmentRequest
  >('/dashboard/delete/enrollment', data);
  return response.data;
};

export const updateUser = async (
  data: DashboardUpdateUserRequest
): Promise<DashboardUpdateUserResponse> => {
  const response = await apiPost<
    DashboardUpdateUserResponse,
    DashboardUpdateUserRequest
  >('/dashboard/update/user', data);
  return response.data;
};
