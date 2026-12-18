import { z } from 'zod';
import { parseInput } from '../../utils/validation.js';
import { logEvent } from '../../utils/logger.js';
import { recordRead, readAnalytics } from './analytics.service.js';

const postParams = z.object({ id: z.uuid() });
const eventSchema = z.strictObject({ eventId: z.uuid() });
const analyticsQuery = z.strictObject({ days: z.enum(['7', '30']).default('7').transform(Number) });

export async function postRead(request, response) {
  const { id } = parseInput(postParams, request.params);
  const { eventId } = parseInput(eventSchema, request.body);
  const authenticated = Boolean(request.user);
  const data = await recordRead(id, eventId, authenticated);
  if (data.recorded) logEvent('info', 'analytics.post_read', { postId: id, authenticated });
  response.set('Cache-Control', 'no-store').status(data.recorded ? 201 : 200).json({ data });
}
export async function getReadAnalytics(request, response) {
  const { days } = parseInput(analyticsQuery, request.query);
  response.set('Cache-Control', 'no-store').json({ data: await readAnalytics(days) });
}
