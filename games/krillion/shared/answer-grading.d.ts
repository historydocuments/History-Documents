export const DEFAULT_GRADING_ENDPOINT: string;

export function requestAnswerGrade(
  endpoint: string | undefined,
  game: 'krillion' | 'noillirk',
  promptId: string,
  answer: string,
  signal: AbortSignal,
): Promise<{ status: 'disabled' | 'miss' | 'error' } | { status: 'accepted'; tier: string }>;
