import { apiGet, apiPost } from '@/src/shared/lib/apiClient';

export type UnlockMethod = 'pin' | 'pattern';
export type UnlockAttempt = { method: UnlockMethod; value: string };
export type UnlockStatus = { failures: number; until: number };
export type UnlockResult = UnlockStatus & { unlocked: boolean };

export const getIntroLock = () => apiGet<UnlockStatus>('/intro-unlock');
export const submitIntroUnlock = (attempt: UnlockAttempt) =>
  apiPost<UnlockResult, UnlockAttempt>('/intro-unlock', attempt);
