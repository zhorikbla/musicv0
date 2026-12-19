import { getCachedHomeData } from './home.service.js';

export async function getHome(request, response) {
  const { data, cache } = await getCachedHomeData();
  response.set('X-MusNews-Cache', cache);
  response.json({ data });
}
