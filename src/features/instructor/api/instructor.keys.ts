const all = ['instructors'] as const;

export const instructorKeys = {
  all,
  list: [...all, 'list'] as const,
  major: [...all, 'major'] as const,
};
