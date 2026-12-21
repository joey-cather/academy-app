import { authHandlers } from './authHandlers';
import { courseHandlers } from './courseHandlers';
import { dashboardHandlers } from './dashboardHandlers';
import { inquiryHandlers } from './inquiryHandlers';
import { instructorHandlers } from './instructorHandlers';
import { introUnlockHandlers } from './introUnlockHandlers';

export const handlers = [
  ...authHandlers,
  ...introUnlockHandlers,
  ...inquiryHandlers,
  ...instructorHandlers,
  ...courseHandlers,
  ...dashboardHandlers,
];
