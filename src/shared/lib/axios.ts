import axios, { AxiosHeaders } from 'axios';
import { useAuthStore } from '../hooks/useAuthStore';
import { prepareBrowserApi } from './prepareBrowserApi';

export const axiosInstance = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_ENABLE_MSW === 'true'
      ? '/api'
      : `${process.env.NEXT_PUBLIC_API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

axiosInstance.interceptors.request.use(async (config) => {
  await prepareBrowserApi();
  const token = useAuthStore.getState().accessToken;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

axiosInstance.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    const request = error.config;
    const token = useAuthStore.getState().accessToken;
    const isAuthForm =
      request?.url === '/login' || request?.url === '/register';
    const requestToken = AxiosHeaders.from(request?.headers).get(
      'Authorization'
    );

    if (!isAuthForm && token && requestToken === `Bearer ${token}`) {
      useAuthStore.getState().setAccessToken(null);
    }
  }

  return Promise.reject(error);
});
