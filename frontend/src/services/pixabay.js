/**
 * Service to interact with the Pixabay Video API.
 */

/**
 * Searches for videos on Pixabay.
 * @param {string} apiKey - Pixabay API key.
 * @param {string} query - The search term.
 * @param {number} perPage - Number of results (default 15).
 * @returns {Promise<Array>} List of videos.
 */
export async function searchPixabayVideos(apiKey, query, perPage = 15) {
  if (!apiKey) {
    throw new Error('Pixabay API key is required.');
  }

  const url = `/api-pixabay/api/videos/?key=${apiKey}&q=${encodeURIComponent(query)}&per_page=${perPage}`;

  try {
    const token = localStorage.getItem('token');
    const headers = {};
    if (token) {
      headers['X-Session-Token'] = token;
    }
    const response = await fetch(url, { headers });

    if (!response.ok) {
      if (response.status === 400 || response.status === 401) {
        throw new Error('Unauthorized or bad request: Invalid Pixabay API key.');
      }
      throw new Error(`Pixabay API error: status ${response.status}`);
    }

    const data = await response.json();
    
    // Map Pixabay structure to our standardized format
    return (data.hits || []).map(video => {
      // Pixabay videos are grouped under sizes
      const sizes = video.videos;
      
      // Fallback order: medium -> small -> large -> tiny
      const previewVideo = sizes.medium || sizes.small || sizes.large || sizes.tiny;
      const downloadVideo = sizes.large || sizes.medium || sizes.small || sizes.tiny;
      
      // Construct thumbnail from picture_id
      // Pixabay picture ids are usually hosted on vimeocdn
      const pictureId = video.picture_id;
      const thumbnail = pictureId 
        ? `https://i.vimeocdn.com/video/${pictureId}_640x360.jpg`
        : 'https://images.pexels.com/photos/1108099/pexels-photo-1108099.jpeg'; // fallback placeholder

      return {
        id: `pixabay-${video.id}`,
        source: 'pixabay',
        duration: video.duration,
        width: video.width,
        height: video.height,
        thumbnail: thumbnail,
        previewUrl: previewVideo?.url || '',
        downloadUrl: downloadVideo?.url || '',
        user: video.user || 'Pixabay Creator',
        userUrl: `https://pixabay.com/users/${video.user}-${video.user_id}/`,
        url: video.pageURL,
        tags: video.tags ? video.tags.split(',').map(t => t.trim()) : [],
      };
    });
  } catch (error) {
    console.error('Error searching Pixabay videos:', error);
    throw error;
  }
}
