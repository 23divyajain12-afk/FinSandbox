import type { Request, Response, NextFunction } from 'express';
import type { ApiErrorBody } from '../../shared/types.js';

export class HttpError extends Error {
  status: number;
  code: ApiErrorBody['error']['code'];
  fields?: string[];
  constructor(status: number, code: ApiErrorBody['error']['code'], message: string, fields?: string[]) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    const body: ApiErrorBody = { error: { code: err.code, message: err.message, ...(err.fields ? { fields: err.fields } : {}) } };
    return res.status(err.status).json(body);
  }
  // Never leak internals or request bodies.
  console.error('[api-error]', err instanceof Error ? err.message : 'unknown');
  const body: ApiErrorBody = { error: { code: 'INTERNAL', message: 'Something went wrong.' } };
  return res.status(500).json(body);
}
