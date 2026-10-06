import type { ProblemDefinition } from './problem';
import { parseProblem } from './problemSchema';

export type ProblemLoadErrorKind = 'network' | 'invalid-json' | 'invalid-problem';
export class ProblemLoadError extends Error {
  readonly kind: ProblemLoadErrorKind;
  readonly details: string[];

  constructor(kind: ProblemLoadErrorKind, message: string, details: string[] = []) {
    super(message);
    this.name = 'ProblemLoadError';
    this.kind = kind;
    this.details = details;
  }
}

type ProblemFetcher = (url: string) => Promise<Response>;

/** Loads one content file and rejects it before the renderer sees invalid data. */
export async function loadProblem(url: string, fetcher: ProblemFetcher = fetch): Promise<ProblemDefinition> {
  let response: Response;
  try {
    response = await fetcher(url);
  } catch {
    throw new ProblemLoadError('network', '문제 콘텐츠를 불러오지 못했어요. 문제 목록으로 돌아가 다시 선택해 주세요.');
  }
  if (!response.ok) {
    throw new ProblemLoadError('network', `문제 콘텐츠를 불러오지 못했어요 (${response.status}).`);
  }

  let input: unknown;
  try {
    input = await response.json();
  } catch {
    throw new ProblemLoadError('invalid-json', '문제 파일 형식을 읽을 수 없어요. 콘텐츠 파일을 확인해 주세요.');
  }

  const parsed = parseProblem(input);
  if (!parsed.success) {
    throw new ProblemLoadError('invalid-problem', '문제 규칙을 확인할 수 없어요. 콘텐츠를 수정하거나 다른 문제를 골라 주세요.', parsed.error.issues.map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`));
  }
  return parsed.data as ProblemDefinition;
}
