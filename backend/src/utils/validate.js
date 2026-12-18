import { AppError } from './app-error.js';

export function validate(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const details = result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message }));
    throw new AppError(400, 'VALIDATION_ERROR', 'Некорректные параметры запроса', details);
  }
  return result.data;
}
