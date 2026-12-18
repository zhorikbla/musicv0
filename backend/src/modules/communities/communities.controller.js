import { parseInput } from '../../utils/validation.js';
import { communityRequestSchema, updateOwnCommunitySchema } from './communities.schemas.js';
import { createCommunityRequest, getCommunity, getMyCommunityRequests, listCommunities, updateOwnCommunity } from './communities.service.js';

export async function getCommunities(request, response) { response.json({ data: await listCommunities(request.query) }); }
export async function getCommunityBySlug(request, response) { response.json({ data: { community: await getCommunity(request.params.slug, request.user?.id) } }); }
export async function submitCommunityRequest(request, response) { response.status(201).json({ data: { request: await createCommunityRequest(request.user.id, parseInput(communityRequestSchema, request.body)) } }); }
export async function getMyCommunityRequestList(request, response) { response.json({ data: await getMyCommunityRequests(request.user.id) }); }
export async function patchOwnCommunity(request, response) { response.json({ data: { community: await updateOwnCommunity(request.user.id, parseInput(updateOwnCommunitySchema, request.body)) } }); }
