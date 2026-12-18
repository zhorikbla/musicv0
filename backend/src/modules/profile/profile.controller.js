import { parseInput } from '../../utils/validation.js';
import { changePasswordSchema, updateProfileSchema, updateThemeSchema } from './profile.schemas.js';
import { changePassword, getProfile, updateProfile } from './profile.service.js';

export async function getMyProfile(request, response) {
  response.json({ data: { profile: await getProfile(request.user.id) } });
}

export async function patchMyProfile(request, response) {
  response.json({ data: { profile: await updateProfile(request.user.id, parseInput(updateProfileSchema, request.body)) } });
}

export async function patchTheme(request, response) {
  const { theme } = parseInput(updateThemeSchema, request.body);
  response.json({ data: { profile: await updateProfile(request.user.id, { theme }) } });
}

export async function patchPassword(request, response) {
  await changePassword(request.user.id, parseInput(changePasswordSchema, request.body));
  response.json({ data: { changed: true } });
}
