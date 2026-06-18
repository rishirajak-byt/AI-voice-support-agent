export class ApiQuotaError extends Error {
  constructor(service: string) {
    super(`${service} quota exceeded. Please check your API usage limits.`);
    this.name = 'ApiQuotaError';
  }
}

export class ApiRateLimitError extends Error {
  constructor(service: string) {
    super(`${service} rate limit reached. Please try again in a moment.`);
    this.name = 'ApiRateLimitError';
  }
}

export class PipelineTimeoutError extends Error {
  constructor(stage: string) {
    super(`Pipeline stage "${stage}" timed out after 10 seconds.`);
    this.name = 'PipelineTimeoutError';
  }
}

export function withTimeout<T>(promise: Promise<T>, ms: number, stage: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new PipelineTimeoutError(stage)), ms),
    ),
  ]);
}
