import { getHomeData } from './home.service.js';

export async function getHome(request, response) {
  const data = await getHomeData();
  response.json({ data });
}
