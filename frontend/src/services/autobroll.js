import { searchPexelsVideos } from './pexels';
import { searchPixabayVideos } from './pixabay';
import { searchUnsplashPhotos } from './unsplash';

/**
 * Automatically fetches B-Roll/Stock footage for a query.
 * Checks the user's search preference first and falls back to other services if necessary.
 * 
 * @param {string} query - The search query.
 * @param {object} keys - Configured API keys.
 * @returns {Promise<object|null>} Standardized B-roll/image object or null.
 */
export async function autoFetchBroll(query, keys, orientation = 'landscape') {
  if (!query || !query.trim()) return null;

  const pref = keys.searchPreference || 'both';

  // Order in which to attempt services based on preferences
  const servicesToTry = [];
  
  if (pref === 'pexels') {
    servicesToTry.push('pexels', 'pixabay', 'unsplash');
  } else if (pref === 'pixabay') {
    servicesToTry.push('pixabay', 'pexels', 'unsplash');
  } else if (pref === 'unsplash') {
    servicesToTry.push('unsplash', 'pexels', 'pixabay');
  } else if (pref === 'both' || pref === 'all') {
    servicesToTry.push('pexels', 'pixabay', 'unsplash');
  } else {
    servicesToTry.push('pexels', 'pixabay', 'unsplash');
  }

  for (const service of servicesToTry) {
    try {
      if (service === 'pexels' && keys.pexelsKey) {
        const results = await searchPexelsVideos(keys.pexelsKey, query, orientation, 10);
        if (results && results.length > 0) {
          return results[0];
        }
      }
      if (service === 'pixabay' && keys.pixabayKey) {
        const results = await searchPixabayVideos(keys.pixabayKey, query, 15);
        if (results && results.length > 0) {
          // Filter results by orientation on client-side to be 100% accurate
          const filtered = results.filter(video => {
            if (orientation === 'portrait') return video.height > video.width;
            if (orientation === 'landscape') return video.width >= video.height;
            return true;
          });
          if (filtered.length > 0) {
            return filtered[0];
          }
          return results[0];
        }
      }
      if (service === 'unsplash' && keys.unsplashKey) {
        const results = await searchUnsplashPhotos(keys.unsplashKey, query, 5);
        if (results && results.length > 0) {
          return results[0];
        }
      }
    } catch (err) {
      console.warn(`Auto-fetch search failed for ${service}:`, err);
    }
  }

  return null;
}
