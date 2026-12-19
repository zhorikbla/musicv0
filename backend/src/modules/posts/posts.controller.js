import { parseInput } from '../../utils/validation.js';
import { bookmarksQuery, createPostSchema, postParams, postsQuery, reactionSchema, updatePostSchema } from './posts.schemas.js';
import { createPost, deleteOwnPost, getAvailableAuthors, getBookmarks, getPost, listPosts, removeReaction, setBookmark, setReaction, updatePost } from './posts.service.js';

export async function getPosts(request, response) { const result = await listPosts(parseInput(postsQuery, request.query), request.user); response.json(result); }
export async function getPostById(request, response) { response.json({ data: { post: await getPost(parseInput(postParams, request.params).id, request.user) } }); }
export async function postPost(request, response) { response.status(201).json({ data: { post: await createPost(request.user, parseInput(createPostSchema, request.body)) } }); }
export async function patchPost(request, response) { response.json({ data: { post: await updatePost(request.user, parseInput(postParams, request.params).id, parseInput(updatePostSchema, request.body)) } }); }
export async function deletePost(request, response) { await deleteOwnPost(request.user, parseInput(postParams, request.params).id); response.status(204).end(); }
export async function putReaction(request, response) { const { optionId } = parseInput(reactionSchema, request.body); await setReaction(request.user.id, parseInput(postParams, request.params).id, optionId); response.json({ data: { optionId } }); }
export async function deleteReaction(request, response) { await removeReaction(request.user.id, parseInput(postParams, request.params).id); response.status(204).end(); }
export async function postBookmark(request, response) { await setBookmark(request.user.id, parseInput(postParams, request.params).id, true); response.status(201).json({ data: { bookmarked: true } }); }
export async function deleteBookmark(request, response) { await setBookmark(request.user.id, parseInput(postParams, request.params).id, false); response.status(204).end(); }
export async function getMyBookmarks(request, response) { response.json(await getBookmarks(request.user, parseInput(bookmarksQuery, request.query))); }
export async function getAuthors(request, response) { response.json({ data: await getAvailableAuthors(request.user) }); }
