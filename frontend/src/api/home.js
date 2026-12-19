import {
  artists as fallbackArtists,
  communities as fallbackCommunities,
  events as fallbackEvents,
  posts as fallbackPosts,
  searchItems as fallbackSearchItems,
  weeklyCharts as fallbackWeeklyCharts,
} from '../data/homeData.js';
import { featured90 as fallbackFeatured90 } from '../data/featured90.js';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:3000/api/v1');

export const fallbackHomeData = {
  artists: fallbackArtists,
  communities: fallbackCommunities,
  events: fallbackEvents,
  posts: fallbackPosts,
  searchItems: fallbackSearchItems,
  weeklyCharts: fallbackWeeklyCharts,
  featured90: fallbackFeatured90,
  source: 'fallback',
};

export async function loadHomeData(signal) {
  try {
    const response = await fetch(`${API_URL}/home`, { signal });
    if (!response.ok) throw new Error(`Home API returned ${response.status}`);
    const payload = await response.json();
    return { ...payload.data, source: 'api' };
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    return fallbackHomeData;
  }
}
