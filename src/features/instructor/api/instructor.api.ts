import { apiGet } from '@/src/shared/lib/apiClient';
import type { Instructor } from '../types/type';

export const getMajorInstructors = async (): Promise<Instructor[]> => {
  const response = await apiGet<Instructor[]>('/instructors/major');
  return response.data;
};

export const getInstructors = async (): Promise<Instructor[]> => {
  const response = await apiGet<Instructor[]>('/instructors');
  return response.data;
};
