import { AppError } from '../utils/errors.js';

export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }));
    return next(
      new AppError(issues[0]?.message || 'Invalid request input.', 400, 'VALIDATION_ERROR', issues)
    );
  }
  req[source] = result.data;
  next();
};
