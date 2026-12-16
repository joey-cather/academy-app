import { ApiError, apiGet, apiPost } from '@/src/shared/lib/apiClient';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import type {
  LoginRequest,
  LoginResponse,
  LogoutResponse,
  RegisterRequest,
  RegisterResponse,
  User,
} from '../types/type';

export const getMe = async (): Promise<User | null> => {
  const accessToken = useAuthStore.getState().accessToken;
  try {
    const response = await apiGet<User>('/me');
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) {
      if (accessToken && useAuthStore.getState().accessToken === accessToken) {
        useAuthStore.getState().setAccessToken(null);
      }
      return null;
    }

    throw error;
  }
};

export const loginUser = async (data: LoginRequest): Promise<LoginResponse> => {
  const response = await apiPost<LoginResponse, LoginRequest>('/login', data);
  return response.data;
};

export const logoutUser = async (): Promise<LogoutResponse> => {
  const response = await apiPost<LogoutResponse, null>('/logout', null);
  return response.data;
};

export const createUser = async (
  data: RegisterRequest
): Promise<RegisterResponse> => {
  const response = await apiPost<RegisterResponse, RegisterRequest>(
    '/register',
    data
  );
  return response.data;
};
