import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
import { HttpError } from './errors.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fields = [...new Set(result.error.issues.map((i) => i.path.join('.') || 'body'))];
      return next(new HttpError(400, 'VALIDATION_ERROR', 'Invalid request.', fields));
    }
    req.body = result.data;
    return next();
  };
}
