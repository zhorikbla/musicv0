import { parseInput } from '../../utils/validation.js';
import { createVerification, getArtist, getMyVerifications, listArtists } from './artists.service.js';
import { verificationSchema } from './artists.schemas.js';

export async function getArtists(request, response) { response.json({ data: await listArtists(request.query) }); }
export async function getArtistBySlug(request, response) { response.json({ data: { artist: await getArtist(request.params.slug, request.user?.id) } }); }
export async function submitVerification(request, response) { response.status(201).json({ data: { verification: await createVerification(request.user.id, parseInput(verificationSchema, request.body)) } }); }
export async function getMyVerificationRequests(request, response) { response.json({ data: await getMyVerifications(request.user.id) }); }
