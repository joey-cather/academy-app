import { apiPost } from '@/src/shared/lib/apiClient';
import type { ContactRequest, ContactResponse } from '../types/type';

export const createInquiry = async (
  data: ContactRequest
): Promise<ContactResponse> => {
  const response = await apiPost<ContactResponse, ContactRequest>(
    '/contact',
    data
  );
  return response.data;
};
