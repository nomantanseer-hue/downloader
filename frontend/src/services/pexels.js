/**
 * Service to interact with the Pexels Video API.
 */

/**
 * Searches for videos on Pexels.
 * @param {string} apiKey - Pexels API key.
 * @param {string} query - The search term.
 * @param {string} orientation - 'landscape', 'portrait', or 'square' (optional).
 * @param {number} perPage - Number of results (default 15).
 * @returns {Promise<Array>} List of videos.
 */
export async function searchPexelsVideos(apiKey, query, orientation = 'landscape', perPage = 15) {
  if (!apiKey) {
    throw new Error('Pexels API key is required.');
  }

  let url = `/api-pexels/videos/search?query=${encodeURIComponent(query)}&per_page=${perPage}`;
  if (orientation && orientation !== 'all') {
    url += `&orientation=${orientation}`;
  }

  try {
    const token = localStorage.getItem('token');
    const headers = {
      'Authorization': apiKey,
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
        throw new Error('Unauthorized: Invalid Pexels API key.');
      }
      throw new Error(`Pexels API error: status ${response.status}`);
    }

    const data = await response.json();
    
    // Map Pexels structure to a standardized format
    return (data.videos || []).map(video => {
      // Find a suitable file for previewing and editing (usually HD/SD mp4)
      const mp4Files = video.video_files.filter(f => f.file_type === 'video/mp4');
      
      // Let's sort to prefer mid-range resolutions (e.g., HD or SD) so it plays smoothly in the browser,
      // but keep links to all resolutions.
      const previewFile = mp4Files.find(f => f.width >= 960 && f.width <= 1920) || 
                          mp4Files.find(f => f.width < 960) || 
                          mp4Files[0];

      // Download file (highest resolution)
      const downloadFile = mp4Files.reduce((prev, current) => {
        return (prev.width > current.width) ? prev : current;
      }, mp4Files[0] || {});

      return {
        id: `pexels-${video.id}`,
        source: 'pexels',
        duration: video.duration,
        width: video.width,
        height: video.height,
        thumbnail: video.image, // Main thumbnail image
        previewUrl: previewFile?.link || '',
        downloadUrl: downloadFile?.link || previewFile?.link || '',
        user: video.user?.name || 'Pexels Creator',
        userUrl: video.user?.url || 'https://www.pexels.com',
        url: video.url,
        tags: video.tags || [],
      };
    });
  } catch (error) {
    console.error('Error searching Pexels videos:', error);
    throw error;
  }
}
