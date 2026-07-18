import React, { useState, useEffect } from 'react';
import { Download, Film, Music, Check } from 'lucide-react';

export default function VideoDetails({ info, onDownload, isDownloading }) {
  const [selectedFormat, setSelectedFormat] = useState('');

  // Default select first format
  useEffect(() => {
    if (info && info.formats && info.formats.length > 0) {
      // Prefer best or 1080p if available
      const preferred = info.formats.find(f => f.id === 'best' || f.id === '1080p') || info.formats[0];
      setSelectedFormat(preferred.id);
    }
  }, [info]);

  if (!info) return null;

  // Format seconds to HH:MM:SS
  const formatDuration = (secs) => {
    if (!secs) return '0:00';
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.floor(secs % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleDownload = () => {
    if (!selectedFormat) return;
    onDownload(selectedFormat);
  };

  return (
    <div className="glass-panel video-details-card">
      <div className="video-thumbnail-container">
        {info.thumbnail ? (
          <img src={info.thumbnail} alt={info.title} className="video-thumbnail" />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>
            No Thumbnail
          </div>
        )}
        {info.duration > 0 && (
          <div className="video-duration">{formatDuration(info.duration)}</div>
        )}
      </div>

      <div className="video-info-content">
        <div className="video-meta">
          <h2>{info.title}</h2>
          <div className="video-author">{info.channel}</div>
        </div>

        <div className="format-selection-zone">
          <h3>Choose Download Format</h3>
          <div className="format-grid">
            {info.formats.map((fmt) => {
              const isAudio = fmt.id === 'mp3' || fmt.id === 'm4a';
              return (
                <div
                  key={fmt.id}
                  className={`format-card ${selectedFormat === fmt.id ? 'selected' : ''}`}
                  onClick={() => setSelectedFormat(fmt.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="format-quality">{fmt.name}</span>
                    {selectedFormat === fmt.id && <Check size={16} color="var(--accent-cyan)" />}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.25rem' }}>
                    {isAudio ? <Music size={12} color="var(--accent-purple)" /> : <Film size={12} color="var(--accent-cyan)" />}
                    <span className="format-ext">{fmt.ext}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          onClick={handleDownload}
          className="btn btn-primary"
          style={{ width: '100%', padding: '1rem', fontSize: '1.05rem' }}
          disabled={isDownloading || !selectedFormat}
        >
          <Download size={20} />
          {isDownloading ? 'Adding to Queue...' : 'Start Download'}
        </button>
      </div>
    </div>
  );
}
