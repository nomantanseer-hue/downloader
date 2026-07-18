import React, { useState, useEffect } from 'react';
import { Search, Film, Download, Check, ExternalLink, Loader2, Info } from 'lucide-react';
import { searchPexelsVideos } from '../../services/pexels';
import { searchPixabayVideos } from '../../services/pixabay';
import { searchUnsplashPhotos } from '../../services/unsplash';

export default function BrollBrowser({ activeScene, onAssignBroll, keys }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [orientation, setOrientation] = useState('landscape');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Update query when the active scene changes
  useEffect(() => {
    if (activeScene) {
      setSearchQuery(activeScene.search_query || '');
      handleSearch(activeScene.search_query || '', true);
    }
  }, [activeScene?.scene_number]);

  const handleSearch = async (queryToSearch = searchQuery, isAuto = false) => {
    const q = queryToSearch || searchQuery;
    if (!q.trim()) return;

    setLoading(true);
    setError('');
    
    const pref = keys.searchPreference || 'pexels';
    let combinedResults = [];
    let apiErrorMsg = '';

    try {
      // 1. Search Pexels
      if (pref === 'pexels' || pref === 'both' || pref === 'all') {
        if (!keys.pexelsKey) {
          if (!isAuto) apiErrorMsg += 'Missing Pexels API Key. ';
        } else {
          try {
            const pexelsData = await searchPexelsVideos(keys.pexelsKey, q, orientation, 12);
            combinedResults = [...combinedResults, ...pexelsData];
          } catch (err) {
            console.error(err);
            apiErrorMsg += 'Pexels API Error. ';
          }
        }
      }

      // 2. Search Pixabay
      if (pref === 'pixabay' || pref === 'both' || pref === 'all') {
        if (!keys.pixabayKey) {
          if (!isAuto) apiErrorMsg += 'Missing Pixabay API Key. ';
        } else {
          try {
            const pixabayData = await searchPixabayVideos(keys.pixabayKey, q, 12);
            combinedResults = [...combinedResults, ...pixabayData];
          } catch (err) {
            console.error(err);
            apiErrorMsg += 'Pixabay API Error. ';
          }
        }
      }

      // 3. Search Unsplash
      if (pref === 'unsplash' || pref === 'all') {
        if (!keys.unsplashKey) {
          if (!isAuto) apiErrorMsg += 'Missing Unsplash Access Key. ';
        } else {
          try {
            const unsplashData = await searchUnsplashPhotos(keys.unsplashKey, q, 12);
            combinedResults = [...combinedResults, ...unsplashData];
          } catch (err) {
            console.error(err);
            apiErrorMsg += 'Unsplash API Error. ';
          }
        }
      }

      if (combinedResults.length === 0 && apiErrorMsg) {
        setError(apiErrorMsg);
      } else {
        setResults(combinedResults);
      }
    } catch (err) {
      setError('An error occurred during video search.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectVideo = (video) => {
    if (!activeScene) return;
    onAssignBroll(activeScene.scene_number, video);
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Film className="text-secondary" size={20} /> B-Roll Library
      </h3>

      {/* Search Controls */}
      <div className="broll-search-bar">
        <div style={{ flexGrow: 1, position: 'relative' }}>
          <input
            type="text"
            className="form-control"
            style={{ width: '100%', paddingLeft: '36px' }}
            placeholder="Search B-roll footage..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
        </div>
        <button className="btn btn-secondary flex-center" onClick={() => handleSearch()} disabled={loading}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : 'Search'}
        </button>
      </div>

      {/* Orientation selection for Pexels */}
      {(keys.searchPreference === 'pexels' || keys.searchPreference === 'both' || keys.searchPreference === 'all') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', fontSize: '0.8rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Orientation:</span>
          {['all', 'landscape', 'portrait', 'square'].map((opt) => (
            <label key={opt} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', textTransform: 'capitalize' }}>
              <input
                type={opt === 'all' || opt === 'landscape' ? 'radio' : 'radio'} // simple bypass warning
                name="orientation"
                value={opt}
                checked={orientation === opt}
                onChange={(e) => setOrientation(e.target.value)}
                style={{ accentColor: 'var(--secondary)' }}
              />
              {opt}
            </label>
          ))}
        </div>
      )}

      {/* Error and Info Notices */}
      {error && (
        <div className="glass-card" style={{ padding: '12px', marginBottom: '16px', borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.05)', fontSize: '0.8rem', display: 'flex', gap: '8px', color: 'var(--danger)' }}>
          <Info size={16} style={{ flexShrink: 0 }} />
          <span>{error} Configure correct API keys in the header settings.</span>
        </div>
      )}

      {/* Results Workspace */}
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {loading ? (
          <div className="flex-center" style={{ flexGrow: 1, flexDirection: 'column', gap: '12px' }}>
            <Loader2 size={36} className="animate-spin text-secondary" style={{ animation: 'spin 1s linear infinite' }} />
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Fetching assets...</p>
          </div>
        ) : results.length > 0 ? (
          <div className="broll-grid">
            {results.map((video) => {
              const isAssigned = activeScene?.broll?.id === video.id;
              const isImage = video.type === 'image' || video.source === 'unsplash';
              
              return (
                <div key={video.id} className={`broll-card ${isAssigned ? 'active' : ''}`}>
                  <img src={video.thumbnail} alt={video.tags.join(', ')} className="broll-card-thumb" />
                  
                  {/* Hover video preview */}
                  {!isImage && video.previewUrl && (
                    <video
                      src={video.previewUrl}
                      className="broll-card-hover-video"
                      loop
                      muted
                      playsInline
                      onMouseOver={(e) => e.target.play()}
                      onMouseOut={(e) => {
                        e.target.pause();
                        e.target.currentTime = 0;
                      }}
                    />
                  )}

                  {/* Centered Select Overlay */}
                  <div className="broll-card-hover-overlay" onClick={() => handleSelectVideo(video)}>
                    <button type="button" className="select-clip-btn">
                      <Check size={12} />
                      <span>{isAssigned ? 'Selected' : 'Select'}</span>
                    </button>
                  </div>

                  <div className="broll-card-duration">
                    {isImage ? 'Image' : `${Math.round(video.duration)}s`}
                  </div>

                  <div className="broll-card-actions">
                    
                    <a
                      href={video.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn flex-center btn-icon"
                      style={{ background: 'rgba(255,255,255,0.2)', width: '32px', height: '32px', border: 'none' }}
                      title="Download clip"
                      download
                    >
                      <Download size={14} />
                    </a>

                    <a
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn flex-center btn-icon"
                      style={{ background: 'rgba(255,255,255,0.2)', width: '32px', height: '32px', border: 'none' }}
                      title={`View on ${video.source}`}
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <Film size={36} />
            <p style={{ fontWeight: 600, marginTop: '10px' }}>No footage loaded</p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {activeScene 
                ? `Click search to find footage for "${searchQuery}"`
                : 'Select a storyboard scene or type a query above.'}
            </p>
          </div>
        )}
      </div>
      
      {activeScene && activeScene.broll && (
        <div className="glass-card" style={{ marginTop: '14px', padding: '10px', fontSize: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ color: 'var(--text-secondary)' }}>Assigned clip by: </span>
            <a href={activeScene.broll.userUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--secondary-hover)', textDecoration: 'none', fontWeight: 600 }}>
              {activeScene.broll.user} ({activeScene.broll.source})
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
