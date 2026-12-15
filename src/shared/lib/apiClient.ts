import { isAxiosError, isCancel, type AxiosRequestConfig } from 'axios';
import { axiosInstance } from './axios';
import type { ApiErrorResponse, ApiResponse } from '../types/type';

export class ApiError extends Error implements ApiErrorResponse {
  constructor(
    message: string,
    readonly statusCode?: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  config: AxiosRequestConfig<unknown>
): Promise<ApiResponse<T>> {
  try {
    const response = await axiosInstance.request<ApiResponse<T>>(config);
    return response.data;
  } catch (error) {
    if (!isAxiosError<ApiErrorResponse>(error) || isCancel(error)) {
      throw error;
    }

    if (!error.response) {
      if (!error.request) throw error;
      throw new ApiError('Network error');
    }

    const { data, status } = error.response;
    const message = data?.message;
    throw new ApiError(
      typeof message === 'string' && message.trim()
        ? message
        : `API Error: ${status}`,
      status
    );
  }
}

export const apiGet = <T, P = unknown>(url: string, params?: P) =>
  request<T>({ method: 'GET', url, params });

export const apiPost = <TResponse, TBody>(url: string, body: TBody) =>
  request<TResponse>({ method: 'POST', url, data: body });
