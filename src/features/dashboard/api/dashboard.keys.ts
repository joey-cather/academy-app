export const dashboardKeys = {
  all: ['dashboard'] as const,
  byUser: (userId?: number) => ['dashboard', userId] as const,
};
