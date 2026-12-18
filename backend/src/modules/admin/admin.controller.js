import { parseInput } from '../../utils/validation.js';
import { adminArtistSchema, adminCommunitySchema, chartSchema, citySchema, communityRequestReviewSchema, eventModerationSchema, eventStatusSchema, featuredBlockSchema, postModerationSchema, userStatusSchema, venueSchema, verificationReviewSchema } from './admin.schemas.js';
import { createAdminArtist, createAdminCommunity, createCity, createVenue, getAdminActions, getAdminOverview, moderateEvent, moderatePost, removeReactionOption, reviewCommunityRequest, reviewVerification, setAdminEventStatus, setUserStatus, updateAdminArtist, updateAdminCommunity, updateChart, updateCity, updateFeaturedBlock, updateVenue } from './admin.service.js';

export async function overview(request, response) { response.json({ data: await getAdminOverview(request.query) }); }
export async function patchUser(request, response) { const { status } = parseInput(userStatusSchema, request.body); response.json({ data: await setUserStatus(request.user, request.params.id, status) }); }
export async function postArtist(request, response) { response.status(201).json({ data: await createAdminArtist(request.user, parseInput(adminArtistSchema, request.body)) }); }
export async function patchArtist(request, response) { response.json({ data: await updateAdminArtist(request.user, request.params.id, parseInput(adminArtistSchema.partial(), request.body)) }); }
export async function patchVerification(request, response) { response.json({ data: await reviewVerification(request.user, request.params.id, parseInput(verificationReviewSchema, request.body)) }); }
export async function postCommunity(request, response) { response.status(201).json({ data: await createAdminCommunity(request.user, parseInput(adminCommunitySchema, request.body)) }); }
export async function patchCommunity(request, response) { response.json({ data: await updateAdminCommunity(request.user, request.params.id, parseInput(adminCommunitySchema.partial(), request.body)) }); }
export async function patchCommunityRequest(request, response) { response.json({ data: await reviewCommunityRequest(request.user, request.params.id, parseInput(communityRequestReviewSchema, request.body)) }); }
export async function patchPostModeration(request, response) { response.json({ data: await moderatePost(request.user, request.params.id, parseInput(postModerationSchema, request.body)) }); }
export async function deleteReaction(request, response) { await removeReactionOption(request.user, request.params.id); response.status(204).end(); }
export async function patchEventModeration(request, response) { response.json({ data: await moderateEvent(request.user, request.params.id, parseInput(eventModerationSchema, request.body)) }); }
export async function patchEventStatus(request, response) { const { status } = parseInput(eventStatusSchema, request.body); response.json({ data: await setAdminEventStatus(request.user, request.params.id, status) }); }
export async function postVenue(request, response) { response.status(201).json({ data: await createVenue(request.user, parseInput(venueSchema, request.body)) }); }
export async function patchVenue(request, response) { response.json({ data: await updateVenue(request.user, request.params.id, parseInput(venueSchema.partial(), request.body)) }); }
export async function postCity(request, response) { response.status(201).json({ data: await createCity(request.user, parseInput(citySchema, request.body)) }); }
export async function patchCity(request, response) { response.json({ data: await updateCity(request.user, request.params.id, parseInput(citySchema.partial(), request.body)) }); }
export async function putChart(request, response) { response.json({ data: await updateChart(request.user, request.params.id, parseInput(chartSchema, request.body)) }); }
export async function putFeaturedBlock(request, response) { response.json({ data: await updateFeaturedBlock(request.user, request.params.type, parseInput(featuredBlockSchema, request.body)) }); }
export async function actions(request, response) { response.json({ data: await getAdminActions() }); }
