import React, { useState, useRef } from 'react';
import { Upload, Download, List, CheckCircle, RefreshCw, AlertCircle, Trash2 } from 'lucide-react';

export default function BulkDownloader({ apiBase, token, showToast, isBulkUnlocked, onUnlockSuccess }) {
  const [urlsText, setUrlsText] = useState('');
  const [format, setFormat] = useState('best');
  const [batchList, setBatchList] = useState([]); // Array of { url, status, id, error, title }
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef(null);

  // Lock Screen States
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  // Location / Timezone check for price localization
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const isPakistan = tz.toLowerCase().includes("karachi") || tz.toLowerCase().includes("pakistan");
  const isUK = tz.toLowerCase().includes("london") || tz.toLowerCase().includes("europe");
  const priceText = isPakistan ? "Rs. 2,000" : (isUK ? "£100" : "$100");
  const whatsappUrl = `https://wa.me/923406439217?text=Hi%20let's%20download.online%2C%20I%20want%20to%20buy%20the%20Bulk%20Downloader%20yearly%20access%20for%20${encodeURIComponent(priceText)}!`;

  const handleUnlockSubmit = async (e) => {
    e.preventDefault();
    if (!emailInput.trim() || !passwordInput.trim()) return;

    setUnlockLoading(true);
    setUnlockError('');

    try {
      const res = await fetch(`${apiBase}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim(), password: passwordInput.trim() })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Activation failed: Invalid buyer credentials.');
      }

      onUnlockSuccess(data.token);
      showToast('Bulk Downloader activated successfully!', 'success');
    } catch (err) {
      setUnlockError(err.message);
      showToast(err.message, 'error');
    } finally {
      setUnlockLoading(false);
    }
  };

  const handleParseUrls = () => {
    const lines = urlsText.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && (line.startsWith('http://') || line.startsWith('https://')));
    
    if (lines.length === 0) {
      showToast('No valid URLs found. Make sure they start with http:// or https://', 'error');
      return;
    }

    const newItems = lines.map(url => ({
      url,
      status: 'pending',
      id: '',
      title: url.substring(0, 50) + '...',
      error: ''
    }));

    setBatchList(prev => [...prev, ...newItems]);
    setUrlsText('');
    showToast(`Added ${lines.length} URLs to bulk queue.`, 'success');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const lines = text.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0 && (line.startsWith('http://') || line.startsWith('https://')));

      if (lines.length === 0) {
        showToast('No valid URLs found in the uploaded file.', 'error');
        return;
      }

      const newItems = lines.map(url => ({
        url,
        status: 'pending',
        id: '',
        title: url.substring(0, 50) + '...',
        error: ''
      }));

      setBatchList(prev => [...prev, ...newItems]);
      showToast(`Loaded ${lines.length} URLs from file.`, 'success');
    };
    reader.readAsText(file);
    e.target.value = null; // Clear file input
  };

  const triggerDownloadForUrl = async (url) => {
    // 1. Fetch info
    const infoRes = await fetch(`${apiBase}/api/info`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Token': token
      },
      body: JSON.stringify({ url })
    });

    if (!infoRes.ok) {
      const errData = await infoRes.json().catch(() => ({}));
      throw new Error(errData.detail || 'Failed to analyze URL');
    }

    const info = await infoRes.json();
    
    // 2. Queue download
    const dlRes = await fetch(`${apiBase}/api/download`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Token': token
      },
      body: JSON.stringify({
        url,
        format,
        video_details: {
          title: info.title,
          thumbnail: info.thumbnail,
          channel: info.channel,
          duration: info.duration
        }
      })
    });

    if (!dlRes.ok) {
      const errData = await dlRes.json().catch(() => ({}));
      throw new Error(errData.detail || 'Failed to queue download');
    }

    const dlData = await dlRes.json();
    return { downloadId: dlData.download_id, title: info.title };
  };

  const startBatchDownload = async () => {
    const pendingItems = batchList.filter(item => item.status === 'pending' || item.status === 'failed');
    if (pendingItems.length === 0) {
      showToast('No pending URLs to download.', 'info');
      return;
    }

    setIsProcessing(true);
    showToast(`Starting batch download of ${pendingItems.length} links...`, 'info');

    // Download sequentially or with minor throttle to prevent server congestion
    for (const item of pendingItems) {
      // Mark as active
      setBatchList(prev => prev.map(i => i.url === item.url ? { ...i, status: 'processing' } : i));

      try {
        const result = await triggerDownloadForUrl(item.url);
        setBatchList(prev => prev.map(i => i.url === item.url ? { 
          ...i, 
          status: 'queued', 
          id: result.downloadId,
          title: result.title 
        } : i));
      } catch (err) {
        setBatchList(prev => prev.map(i => i.url === item.url ? { 
          ...i, 
          status: 'failed', 
          error: err.message 
        } : i));
      }
      // Small delay between calls
      await new Promise(r => setTimeout(r, 800));
    }

    setIsProcessing(false);
    showToast('Batch queue submit completed!', 'success');
  };

  const clearQueue = () => {
    setBatchList([]);
    showToast('Cleared bulk queue.', 'info');
  };

  const removeItem = (urlToRemove) => {
    setBatchList(prev => prev.filter(item => item.url !== urlToRemove));
  };

  const completedCount = batchList.filter(i => i.status === 'queued' || i.status === 'completed').length;

  if (!isBulkUnlocked) {
    return (
      <div className="fade-in flex-center" style={{ width: '100%', minHeight: '520px', flexDirection: 'column', padding: '2rem' }}>
        <div className="glass-panel" style={{ width: '100%', maxWidth: '520px', padding: '3rem 2.5rem', textAlign: 'center', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '1.5rem', background: '#ffffff', color: '#000000' }}>
          
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
            <span style={{ fontSize: '2rem' }}>🔒</span>
          </div>

          <div>
            <span style={{ fontSize: '0.65rem', background: '#000000', color: '#ffffff', padding: '4px 10px', borderRadius: '10px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Premium Tool
            </span>
            <h2 style={{ fontSize: '1.8rem', fontWeight: '800', fontFamily: 'Outfit', marginTop: '0.75rem', color: '#000' }}>
              Bulk Downloader Locked
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#666', lineHeight: '1.6', marginTop: '0.5rem' }}>
              Unlock the **Bulk Downloader** and the **Link Extractor Extension** to extract and download thousands of links in parallel.
            </p>
          </div>

          <div style={{ background: '#f9f9f9', padding: '1rem', borderRadius: '8px', border: '1px solid #eaeaea', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#666', fontWeight: '600' }}>Access Fee:</span>
            <strong style={{ fontSize: '1.3rem', color: '#000', fontFamily: 'Outfit' }}>{priceText} / Year</strong>
          </div>

          {/* Login Unlock Form */}
          <form onSubmit={handleUnlockSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', textAlign: 'left' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: '700', color: '#333' }}>Buyer Email</label>
              <input 
                type="email" 
                placeholder="your-email@schoolsit.pk" 
                className="url-input" 
                style={{ width: '100%', background: '#fff', border: '1px solid #ccc', color: '#000', padding: '0.6rem' }}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                disabled={unlockLoading}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: '700', color: '#333' }}>Buyer Password</label>
              <input 
                type="password" 
                placeholder="••••••••" 
                className="url-input" 
                style={{ width: '100%', background: '#fff', border: '1px solid #ccc', color: '#000', padding: '0.6rem' }}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                disabled={unlockLoading}
              />
            </div>

            {unlockError && (
              <span style={{ fontSize: '0.75rem', color: 'var(--danger)', fontWeight: '600' }}>{unlockError}</span>
            )}

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '0.8rem', background: '#000000', color: '#ffffff', border: 'none', fontWeight: '700', marginTop: '0.5rem' }}
              disabled={unlockLoading || !emailInput.trim() || !passwordInput.trim()}
            >
              {unlockLoading ? 'Activating...' : 'Unlock Tool'}
            </button>
          </form>

          <hr style={{ border: '0', borderTop: '1px solid #eaeaea', margin: '0.5rem 0' }} />

          <a 
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary flex-center"
            style={{ width: '100%', padding: '0.8rem', textDecoration: 'none', background: 'transparent', border: '1px solid #000000', color: '#000000', fontWeight: '700', fontSize: '0.9rem', gap: '6px' }}
          >
            💬 Contact WhatsApp to Buy Access
          </a>

        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '2rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }} className="fade-in">
      
      {/* List / Queue viewport */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', fontFamily: 'Outfit' }}>
              Bulk Queue ({batchList.length} links)
            </h3>
            {batchList.length > 0 && (
              <button 
                onClick={clearQueue} 
                className="btn btn-secondary flex-center"
                style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)', gap: '4px' }}
                disabled={isProcessing}
              >
                <Trash2 size={12} /> Clear Queue
              </button>
            )}
          </div>

          {/* Progress Summary */}
          {batchList.length > 0 && (
            <div style={{ background: 'var(--bg-tertiary)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: '600', marginBottom: '6px' }}>
                <span>Submit Progress</span>
                <span>{completedCount} / {batchList.length} queued</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                <div 
                  style={{ 
                    width: `${(completedCount / batchList.length) * 100}%`, 
                    height: '100%', 
                    background: 'var(--accent-gradient)',
                    transition: 'width 0.4s ease'
                  }}
                />
              </div>
            </div>
          )}

          {/* Active Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '420px', overflowY: 'auto', minHeight: '260px' }}>
            {batchList.length > 0 ? (
              batchList.map((item, idx) => (
                <div 
                  key={idx}
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    padding: '0.75rem 1rem', 
                    borderRadius: '8px', 
                    background: 'var(--bg-tertiary)', 
                    border: '1px solid var(--glass-border)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', maxWidth: '75%' }}>
                    <span 
                      style={{ 
                        fontSize: '0.82rem', 
                        fontWeight: '600', 
                        overflow: 'hidden', 
                        textOverflow: 'ellipsis', 
                        whiteSpace: 'nowrap' 
                      }}
                      title={item.url}
                    >
                      {item.title}
                    </span>
                    <span 
                      style={{ 
                        fontSize: '0.7rem', 
                        color: 'var(--text-muted)', 
                        overflow: 'hidden', 
                        textOverflow: 'ellipsis', 
                        whiteSpace: 'nowrap' 
                      }}
                    >
                      {item.url}
                    </span>
                    {item.error && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--danger)', display: 'block', marginTop: '2px' }}>
                        Error: {item.error}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ 
                      fontSize: '0.7rem', 
                      padding: '2px 8px', 
                      borderRadius: '10px', 
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      background: item.status === 'queued' ? 'rgba(16, 185, 129, 0.1)' : item.status === 'failed' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                      color: item.status === 'queued' ? '#10b981' : item.status === 'failed' ? '#ef4444' : '#f59e0b'
                    }}>
                      {item.status}
                    </span>
                    <button 
                      onClick={() => removeItem(item.url)} 
                      className="btn-icon" 
                      style={{ color: 'var(--text-muted)', border: 'none', background: 'transparent', padding: '4px' }}
                      disabled={isProcessing}
                    >
                      &times;
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex-center" style={{ flexDirection: 'column', gap: '1rem', height: '260px', border: '1px dashed var(--glass-border)', borderRadius: '8px' }}>
                <List size={40} style={{ color: 'var(--text-muted)' }} />
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: '600' }}>No URLs added yet</p>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Paste a list of URLs on the right panel or upload a list file.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Input panel side column */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700', fontFamily: 'Outfit' }}>
            Add Bulk Links
          </h3>

          {/* Text input */}
          <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: '600' }}>Paste URLs (One per line):</label>
            <textarea
              className="setting-input"
              rows="6"
              style={{ resize: 'vertical', width: '100%', fontSize: '0.8rem', fontFamily: 'monospace' }}
              placeholder="https://youtube.com/watch?v=...\nhttps://vimeo.com/..."
              value={urlsText}
              onChange={(e) => setUrlsText(e.target.value)}
              disabled={isProcessing}
            />
          </div>

          <button 
            onClick={handleParseUrls} 
            className="btn btn-secondary"
            style={{ width: '100%', padding: '0.6rem' }}
            disabled={isProcessing || !urlsText.trim()}
          >
            Add to Queue
          </button>

          <hr style={{ border: '0', borderTop: '1px solid var(--glass-border)', margin: '8px 0' }} />

          {/* File Upload */}
          <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: '600' }}>Upload List File (.txt or .csv):</label>
            <button 
              onClick={() => fileInputRef.current?.click()} 
              className="btn btn-secondary flex-center"
              style={{ width: '100%', padding: '0.6rem', gap: '6px', borderStyle: 'dashed' }}
              disabled={isProcessing}
            >
              <Upload size={14} /> Upload Text File
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              accept=".txt,.csv" 
              onChange={handleFileUpload}
            />
          </div>

          <hr style={{ border: '0', borderTop: '1px solid var(--glass-border)', margin: '8px 0' }} />

          {/* Select Format */}
          <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: '600' }}>Download Format Preset:</label>
            <select
              className="form-control form-select"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              disabled={isProcessing}
              style={{ width: '100%' }}
            >
              <option value="best">Best Quality (Auto)</option>
              <option value="1080p">Full HD (1080p)</option>
              <option value="720p">HD (720p)</option>
              <option value="mp3">Audio Only (MP3)</option>
              <option value="m4a">Audio Only (M4A)</option>
            </select>
          </div>

          {/* Action button */}
          <button 
            onClick={startBatchDownload} 
            className="btn btn-primary flex-center"
            style={{ width: '100%', padding: '0.75rem', gap: '6px', background: 'var(--accent-gradient)', border: 'none', color: '#030014', fontWeight: '700' }}
            disabled={isProcessing || batchList.filter(i => i.status === 'pending').length === 0}
          >
            {isProcessing ? (
              <>
                <RefreshCw size={16} className="spin-slow" /> Submitting Queue...
              </>
            ) : (
              <>
                <Download size={16} /> Start Bulk Download
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
