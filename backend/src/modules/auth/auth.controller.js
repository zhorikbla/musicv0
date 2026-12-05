import { ZodError } from 'zod';
import { AppError } from '../../utils/app-error.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import { getCurrentUser, loginUser, registerUser } from './auth.service.js';

function parse(schema, body) {
  try {
    return schema.parse(body);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Проверьте заполненные поля', error.flatten());
    }
    throw error;
  }
}

export async function register(request, response) {
  const result = await registerUser(parse(registerSchema, request.body));
  response.status(201).json({ data: result });
}

export async function login(request, response) {
  const result = await loginUser(parse(loginSchema, request.body));
  response.json({ data: result });
}

export async function me(request, response) {
  response.json({ data: { user: await getCurrentUser(request.user) } });
}
