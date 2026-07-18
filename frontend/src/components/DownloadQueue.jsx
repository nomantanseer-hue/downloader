import React from 'react';
import { X, RefreshCw, Layers, CheckCircle2, AlertTriangle, Play } from 'lucide-react';

export default function DownloadQueue({ queue, onCancel }) {
  // Filter for active downloads (downloading, queued, processing/converting)
  const activeItems = Object.values(queue).filter(item => 
    ['queued', 'downloading', 'processing'].includes(item.status)
  );

  if (activeItems.length === 0) return null;

  // Format bytes to MB
  const formatSize = (bytes) => {
    if (!bytes) return '0 MB';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'queued': return 'status-queued';
      case 'downloading': return 'status-downloading';
      case 'processing': return 'status-processing';
      case 'completed': return 'status-completed';
      case 'failed': return 'status-failed';
      case 'cancelled': return 'status-cancelled';
      default: return '';
    }
  };

  const getStatusText = (item) => {
    if (item.status === 'downloading') {
      return `Downloading (${item.percent}% - ${item.speed} - ETA: ${item.eta})`;
    }
    if (item.status === 'processing') {
      return 'Processing / Merging files...';
    }
    if (item.status === 'queued') {
      return 'Waiting in queue...';
    }
    return item.status;
  };

  return (
    <div className="glass-panel fade-in">
      <h3 className="section-title">
        <Layers size={18} color="var(--accent-cyan)" />
        Active Downloads ({activeItems.length})
      </h3>
      <div className="queue-list">
        {activeItems.map((item) => (
          <div key={item.id} className="queue-item">
            {item.thumbnail ? (
              <img src={item.thumbnail} alt={item.title} className="queue-thumbnail" />
            ) : (
              <div className="queue-thumbnail" style={{ background: 'var(--bg-tertiary)' }} />
            )}
            
            <div className="queue-details">
              <span className="queue-title" title={item.title}>{item.title}</span>
              
              <div className="progress-bar-container">
                <div 
                  className={`progress-bar-fill ${item.status === 'downloading' ? 'active' : ''}`}
                  style={{ 
                    width: `${item.percent || 0}%`,
                    background: item.status === 'processing' 
                      ? 'linear-gradient(90deg, #f59e0b, #fde047)' 
                      : 'var(--accent-gradient)'
                  }}
                />
              </div>

              <div className="queue-meta-text">
                <span>{getStatusText(item)}</span>
                {item.downloaded_bytes > 0 && (
                  <span>
                    {formatSize(item.downloaded_bytes)} 
                    {item.total_bytes > 0 && ` / ${formatSize(item.total_bytes)}`}
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', justifyContent: 'center' }}>
              <span className={`queue-status-badge ${getStatusBadgeClass(item.status)}`}>
                {item.status}
              </span>
              {['queued', 'downloading'].includes(item.status) && (
                <button
                  className="btn btn-danger"
                  style={{ padding: '0.4rem 0.6rem', fontSize: '0.75rem', alignSelf: 'center', width: '100%', gap: '0.25rem' }}
                  onClick={() => onCancel(item.id)}
                >
                  <X size={12} />
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
