/**
 * Service to interact with the Unsplash Photo API.
 */

/**
 * Searches for photos on Unsplash.
 * @param {string} apiKey - Unsplash access key.
 * @param {string} query - The search term.
 * @param {number} perPage - Number of results (default 15).
 * @returns {Promise<Array>} List of standardized image objects.
 */
export async function searchUnsplashPhotos(apiKey, query, perPage = 15) {
  if (!apiKey) {
    throw new Error('Unsplash API key is required.');
  }

  const url = `/api-unsplash/search/photos?query=${encodeURIComponent(query)}&per_page=${perPage}`;

  try {
    const token = localStorage.getItem('token');
    const headers = {
      'Authorization': `Client-ID ${apiKey}`,
    };
    if (token) {
      headers['X-Session-Token'] = token;
    }
    const response = await fetch(url, {
      method: 'GET',
      headers: headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Unauthorized: Invalid Unsplash API key.');
      }
      throw new Error(`Unsplash API error: status ${response.status}`);
    }

    const data = await response.json();
    
    // Map Unsplash structure to our standardized format
    return (data.results || []).map(photo => ({
      id: `unsplash-${photo.id}`,
      source: 'unsplash',
      duration: 5, // default duration representation for static images on timeline
      width: photo.width,
      height: photo.height,
      thumbnail: photo.urls.thumb || photo.urls.small,
      previewUrl: photo.urls.regular || photo.urls.small,
      downloadUrl: photo.urls.full || photo.urls.regular,
      user: photo.user?.name || 'Unsplash Photographer',
      userUrl: photo.user?.links?.html || 'https://unsplash.com',
      url: photo.links?.html || 'https://unsplash.com',
      tags: photo.tags ? photo.tags.map(t => t.title).filter(Boolean) : [query],
      type: 'image',
    }));
  } catch (error) {
    console.error('Error searching Unsplash photos:', error);
    throw error;
  }
}
