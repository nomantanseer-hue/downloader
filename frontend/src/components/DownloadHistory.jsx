import React from 'react';
import { History, Play, Folder, Trash2, CheckCircle2, AlertTriangle, XCircle, Download } from 'lucide-react';

export default function DownloadHistory({ historyList, onPlay, onOpenFolder, onDelete, token }) {
  if (historyList.length === 0) {
    return (
      <div className="glass-panel fade-in" style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-muted)' }}>
        <History size={36} style={{ marginBottom: '1rem', opacity: 0.5 }} />
        <p>No download history found. Downloaded videos will appear here!</p>
      </div>
    );
  }

  // Format bytes to MB/GB
  const formatSize = (bytes) => {
    if (!bytes) return 'N/A';
    const mb = bytes / (1024 * 1024);
    if (mb > 1024) {
      return `${(mb / 1024).toFixed(1)} GB`;
    }
    return `${mb.toFixed(1)} MB`;
  };

  // Format date
  const formatDate = (isoString) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, { 
        month: 'short', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } catch (e) {
      return 'Unknown date';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 size={16} color="var(--color-success)" />;
      case 'failed':
        return <AlertTriangle size={16} color="var(--color-error)" />;
      case 'cancelled':
        return <XCircle size={16} color="var(--text-muted)" />;
      default:
        return null;
    }
  };

  return (
    <div className="glass-panel fade-in">
      <h3 className="section-title">
        <History size={18} color="var(--accent-cyan)" />
        Download History ({historyList.length})
      </h3>
      <div className="history-list">
        {historyList.map((item) => {
          const isCompleted = item.status === 'completed';
          return (
            <div key={item.id} className="history-item">
              <div className="history-main">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {getStatusIcon(item.status)}
                </div>
                
                <div className="history-text">
                  {isCompleted ? (
                    <span 
                      className="history-title" 
                      title="Click to open file"
                      onClick={() => onPlay(item.filepath)}
                    >
                      {item.title}
                    </span>
                  ) : (
                    <span className="history-title-inactive" style={{ color: 'var(--text-muted)' }}>
                      {item.title}
                    </span>
                  )}
                  
                  <div className="history-details">
                    <span>{item.format_name || item.format_id}</span>
                    <span>{formatSize(item.filesize)}</span>
                    <span>{formatDate(item.created_at)}</span>
                    {item.error && (
                      <span style={{ color: 'var(--color-error)', fontStyle: 'italic' }}>
                        Error: {item.error}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="history-actions">
                {isCompleted && (
                  <>
                    <button 
                      className="btn-icon" 
                      title="Play/Open file"
                      onClick={() => onPlay(item.filepath)}
                    >
                      <Play size={16} />
                    </button>
                    <button 
                      className="btn-icon" 
                      title="Show in folder"
                      onClick={() => onOpenFolder()}
                    >
                      <Folder size={16} />
                    </button>
                    <a 
                      href={`${window.location.host.includes('5173') ? 'http://localhost:8000' : ''}/api/downloads/${item.id}/file?token=${token}`} 
                      download 
                      className="btn-icon" 
                      title="Download to PC"
                    >
                      <Download size={16} />
                    </a>
                  </>
                )}
                <button 
                  className="btn-icon" 
                  title="Remove from history"
                  style={{ color: '#ef4444' }}
                  onClick={() => onDelete(item.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
