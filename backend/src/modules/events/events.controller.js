import { parseInput } from '../../utils/validation.js';
import { attendanceSchema, createEventSchema, updateEventSchema } from './events.schemas.js';
import { createEvent, getEvent, getEventOptions, listEvents, removeAttendance, setAttendance, subscribeEvent, unsubscribeEvent, updateEvent } from './events.service.js';

export async function getEvents(request, response) { response.json({ data: await listEvents(request.query, request.user), page: { nextCursor: null, hasMore: false } }); }
export async function getEventBySlug(request, response) { response.json({ data: { event: await getEvent(request.params.slug, request.user) } }); }
export async function postEvent(request, response) { response.status(201).json({ data: { event: await createEvent(request.user, parseInput(createEventSchema, request.body)) } }); }
export async function patchEvent(request, response) { response.json({ data: { event: await updateEvent(request.user, request.params.id, parseInput(updateEventSchema, request.body)) } }); }
export async function putAttendance(request, response) { const { status } = parseInput(attendanceSchema, request.body); await setAttendance(request.user.id, request.params.id, status); response.json({ data: { status } }); }
export async function deleteAttendance(request, response) { await removeAttendance(request.user.id, request.params.id); response.status(204).end(); }
export async function postEventSubscription(request, response) { await subscribeEvent(request.user.id, request.params.id); response.status(201).json({ data: { subscribed: true } }); }
export async function deleteEventSubscription(request, response) { await unsubscribeEvent(request.user.id, request.params.id); response.status(204).end(); }
export async function getOptions(request, response) { response.json({ data: await getEventOptions(request.user) }); }
