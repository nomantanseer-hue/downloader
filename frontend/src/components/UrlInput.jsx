import React, { useState } from 'react';
import { Link, Clipboard, HelpCircle } from 'lucide-react';

export default function UrlInput({ onSubmit, isLoading }) {
  const [url, setUrl] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    onSubmit(url.trim());
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text);
      }
    } catch (err) {
      console.error('Failed to read clipboard: ', err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="downloader-input-area fade-in">
      <div className={`input-wrapper ${isFocused ? 'active-glow' : ''}`}>
        <div className="input-icon">
          <Link size={20} />
        </div>
        <input
          type="text"
          placeholder="Paste video or audio URL here (YouTube, Twitter, Vimeo, etc.)"
          className="url-input"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          disabled={isLoading}
        />
        <div className="input-buttons">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handlePaste}
            title="Paste from clipboard"
            disabled={isLoading}
            style={{ padding: '0.5rem 0.75rem' }}
          >
            <Clipboard size={18} />
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isLoading || !url.trim()}
          >
            {isLoading ? 'Analyzing...' : 'Fetch Info'}
          </button>
        </div>
      </div>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem', paddingLeft: '0.5rem' }}>
        <HelpCircle size={14} />
        <span>Supports YouTube in 4K/1080p/720p/MP3, Twitter/X, TikTok, Reddit, Vimeo and 1000+ others.</span>
      </div>
    </form>
  );
}
