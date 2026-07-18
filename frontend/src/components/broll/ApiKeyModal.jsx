import React, { useState, useEffect } from 'react';
import { Key, Eye, EyeOff, Settings, Sparkles, Check, HelpCircle } from 'lucide-react';

export default function ApiKeyModal({ isOpen, onClose, onSave }) {
  const [openRouterKey, setOpenRouterKey] = useState('');
  const [pexelsKey, setPexelsKey] = useState('');
  const [pixabayKey, setPixabayKey] = useState('');
  const [unsplashKey, setUnsplashKey] = useState('');
  const [selectedModel, setSelectedModel] = useState('meta-llama/llama-3.1-8b-instruct:free');
  const [searchPreference, setSearchPreference] = useState('pexels');
  
  const [showORKey, setShowORKey] = useState(false);
  const [showPexelsKey, setShowPexelsKey] = useState(false);
  const [showPixabayKey, setShowPixabayKey] = useState(false);
  const [showUnsplashKey, setShowUnsplashKey] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    // Load keys from localStorage
    setOpenRouterKey(localStorage.getItem('openrouter_key') || '');
    setPexelsKey(localStorage.getItem('pexels_key') || '');
    setPixabayKey(localStorage.getItem('pixabay_key') || '');
    setUnsplashKey(localStorage.getItem('unsplash_key') || '');
    setSelectedModel(localStorage.getItem('openrouter_model') || 'meta-llama/llama-3.1-8b-instruct:free');
    setSearchPreference(localStorage.getItem('stock_preference') || 'pexels');
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem('openrouter_key', openRouterKey.trim());
    localStorage.setItem('pexels_key', pexelsKey.trim());
    localStorage.setItem('pixabay_key', pixabayKey.trim());
    localStorage.setItem('unsplash_key', unsplashKey.trim());
    localStorage.setItem('openrouter_model', selectedModel);
    localStorage.setItem('stock_preference', searchPreference);
    
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onSave({
        openRouterKey: openRouterKey.trim(),
        pexelsKey: pexelsKey.trim(),
        pixabayKey: pixabayKey.trim(),
        unsplashKey: unsplashKey.trim(),
        selectedModel,
        searchPreference,
      });
      onClose();
    }, 800);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel">
        <div className="modal-header">
          <h3 className="flex-center gap-sm">
            <Settings className="text-primary glow-text" size={24} />
            API Configurations
          </h3>
          <button className="btn-icon" onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
            &times;
          </button>
        </div>

        <div className="modal-body">
          {/* OpenRouter Key */}
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="flex-center gap-sm">
                <Sparkles size={16} className="text-primary" />
                OpenRouter API Key (Required for AI)
              </label>
              <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.75rem', color: 'var(--primary-hover)', textDecoration: 'none' }} className="flex-center gap-sm">
                Get Key <HelpCircle size={12} />
              </a>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                type={showORKey ? 'text' : 'password'}
                className="form-control"
                style={{ width: '100%', paddingRight: '40px' }}
                placeholder="sk-or-v1-..."
                value={openRouterKey}
                onChange={(e) => setOpenRouterKey(e.target.value)}
              />
              <button
                type="button"
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                onClick={() => setShowORKey(!showORKey)}
              >
                {showORKey ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Model Selector */}
          <div className="form-group">
            <label>AI Analysis Model</label>
            <select
              className="form-control form-select"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
            >
              <option value="meta-llama/llama-3.1-8b-instruct:free">Llama 3.1 8B Instruct (Free of Cost, Fast)</option>
              <option value="google/gemma-2-9b-it:free">Gemma 2 9B (Free of Cost, Balanced)</option>
              <option value="qwen/qwen-2-7b-instruct:free">Qwen 2 7B Instruct (Free of Cost, Light)</option>
              <option value="google/gemini-2.5-flash">Gemini 2.5 Flash (Paid, Recommended)</option>
              <option value="google/gemini-2.5-pro">Gemini 2.5 Pro (Paid, High Quality)</option>
              <option value="meta-llama/llama-3.1-70b-instruct">Llama 3.1 70B Instruct (Paid, Balanced)</option>
              <option value="anthropic/claude-3-5-sonnet">Claude 3.5 Sonnet (Paid, Advanced)</option>
            </select>
          </div>

          <hr style={{ border: '0', borderTop: '1px solid var(--glass-border)', margin: '20px 0' }} />

          {/* Stock Search Preference */}
          <div className="form-group">
            <label>Default B-Roll Media Provider</label>
            <select
              className="form-control form-select"
              value={searchPreference}
              onChange={(e) => setSearchPreference(e.target.value)}
            >
              <option value="pexels">Pexels (Stock Videos)</option>
              <option value="pixabay">Pixabay (Stock Videos)</option>
              <option value="unsplash">Unsplash (Stock Images)</option>
              <option value="all">All Providers (Combined Videos & Images)</option>
            </select>
          </div>

          {/* Pexels API Key */}
          {(searchPreference === 'pexels' || searchPreference === 'both' || searchPreference === 'all') && (
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="flex-center gap-sm">
                  <Key size={16} className="text-secondary" />
                  Pexels API Key (Free B-Roll)
                </label>
                <a href="https://www.pexels.com/api/new/" target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.75rem', color: 'var(--secondary-hover)', textDecoration: 'none' }} className="flex-center gap-sm">
                  Get Key <HelpCircle size={12} />
                </a>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPexelsKey ? 'text' : 'password'}
                  className="form-control"
                  style={{ width: '100%', paddingRight: '40px' }}
                  placeholder="Enter Pexels API Key"
                  value={pexelsKey}
                  onChange={(e) => setPexelsKey(e.target.value)}
                />
                <button
                  type="button"
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  onClick={() => setShowPexelsKey(!showPexelsKey)}
                >
                  {showPexelsKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          )}

          {/* Pixabay API Key */}
          {(searchPreference === 'pixabay' || searchPreference === 'both' || searchPreference === 'all') && (
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="flex-center gap-sm">
                  <Key size={16} style={{ color: 'var(--accent-pink)' }} />
                  Pixabay API Key (Free B-Roll)
                </label>
                <a href="https://pixabay.com/api/docs/" target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.75rem', color: 'var(--accent-pink)', textDecoration: 'none' }} className="flex-center gap-sm">
                  Get Key <HelpCircle size={12} />
                </a>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPixabayKey ? 'text' : 'password'}
                  className="form-control"
                  style={{ width: '100%', paddingRight: '40px' }}
                  placeholder="Enter Pixabay API Key"
                  value={pixabayKey}
                  onChange={(e) => setPixabayKey(e.target.value)}
                />
                <button
                  type="button"
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  onClick={() => setShowPixabayKey(!showPixabayKey)}
                >
                  {showPixabayKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          )}

          {/* Unsplash API Key */}
          {(searchPreference === 'unsplash' || searchPreference === 'all') && (
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="flex-center gap-sm">
                  <Key size={16} style={{ color: 'var(--primary)' }} />
                  Unsplash Access Key (Free Photos)
                </label>
                <a href="https://unsplash.com/oauth/applications" target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.75rem', color: 'var(--primary-hover)', textDecoration: 'none' }} className="flex-center gap-sm">
                  Get Key <HelpCircle size={12} />
                </a>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showUnsplashKey ? 'text' : 'password'}
                  className="form-control"
                  style={{ width: '100%', paddingRight: '40px' }}
                  placeholder="Enter Unsplash Access Key"
                  value={unsplashKey}
                  onChange={(e) => setUnsplashKey(e.target.value)}
                />
                <button
                  type="button"
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  onClick={() => setShowUnsplashKey(!showUnsplashKey)}
                >
                  {showUnsplashKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={isSaved}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={isSaved}>
            {isSaved ? (
              <span className="flex-center gap-sm">
                <Check size={18} /> Saved!
              </span>
            ) : (
              'Save Configuration'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
