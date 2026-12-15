'use client';

import { useMutation } from '@tanstack/react-query';
import { createInquiry } from './inquiry.api';

export const useCreateInquiryMutation = () =>
  useMutation({ mutationFn: createInquiry });
