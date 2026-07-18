import React, { useState, useRef } from 'react';
import { Type, FileText, Music, Play, Sparkles, Upload, Trash2, Clock } from 'lucide-react';

export default function InputSection({ onProcessText, audioFile, onAudioUpload, onClearAudio, isProcessing, processingStatus, onGenerateAiScript }) {
  const [activeTab, setActiveTab] = useState('prompt');
  const [inputText, setInputText] = useState('');
  const [targetDuration, setTargetDuration] = useState(60);
  const [showMagicPanel, setShowMagicPanel] = useState(false);
  const [magicTopic, setMagicTopic] = useState('');
  const [magicDuration, setMagicDuration] = useState(30);
  const [useAI, setUseAI] = useState(true);
  const [orientation, setOrientation] = useState('landscape');
  const audioInputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onProcessText(inputText, activeTab === 'transcript', targetDuration, useAI, orientation);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Create temporary audio element to extract duration
    const objectUrl = URL.createObjectURL(file);
    const tempAudio = new Audio(objectUrl);
    
    tempAudio.addEventListener('loadedmetadata', () => {
      const duration = Math.round(tempAudio.duration);
      onAudioUpload(file, objectUrl, duration);
      setTargetDuration(duration); // auto align duration to the voiceover
    });
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0, fontSize: '1.1rem', fontWeight: '700' }}>
          <Type className="text-primary" size={20} /> Input Source
        </h3>
        {activeTab === 'prompt' && (
          <button
            type="button"
            onClick={() => setShowMagicPanel(!showMagicPanel)}
            className="btn btn-secondary flex-center magic-wand-glow"
            style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', gap: '0.3rem', border: 'none', color: '#fff', outline: 'none' }}
          >
            <Sparkles size={12} />
            AI Magic Writer
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="segmented-control">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'prompt' ? 'active' : ''}`}
          onClick={() => setActiveTab('prompt')}
        >
          <span className="flex-center gap-sm" style={{ fontSize: '0.82rem' }}>
            <Sparkles size={13} /> Prompt
          </span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'transcript' ? 'active' : ''}`}
          onClick={() => setActiveTab('transcript')}
        >
          <span className="flex-center gap-sm" style={{ fontSize: '0.82rem' }}>
            <FileText size={13} /> Transcript
          </span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'media' ? 'active' : ''}`}
          onClick={() => setActiveTab('media')}
        >
          <span className="flex-center gap-sm" style={{ fontSize: '0.82rem' }}>
            <Music size={13} /> Audio
          </span>
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        {activeTab !== 'media' ? (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.5rem' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: '600', color: 'var(--text-muted)' }}>
                {activeTab === 'prompt' 
                  ? 'Enter topic or voiceover script:' 
                  : 'Paste transcript with timestamps:'}
              </label>
            </div>

            {showMagicPanel && activeTab === 'prompt' && (
              <div className="glass-panel fade-in" style={{ padding: '1rem', marginTop: '0.25rem', marginBottom: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', border: '1px solid var(--accent-cyan)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--accent-text)' }}>AI Script Topic / Idea</label>
                  <input
                    type="text"
                    className="setting-input"
                    placeholder="e.g. Benefits of waking up early at 5 AM"
                    value={magicTopic}
                    onChange={(e) => setMagicTopic(e.target.value)}
                    style={{ fontSize: '0.85rem', padding: '0.5rem' }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Duration: {magicDuration}s</label>
                    <input 
                      type="range" 
                      min="15" 
                      max="120" 
                      step="5" 
                      value={magicDuration}
                      onChange={(e) => setMagicDuration(parseInt(e.target.value))}
                      style={{ cursor: 'pointer', width: '100px' }}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                    disabled={isProcessing || !magicTopic.trim()}
                    onClick={async () => {
                      if (onGenerateAiScript) {
                        const scriptText = await onGenerateAiScript(magicTopic, magicDuration);
                        if (scriptText) {
                          setInputText(scriptText);
                          setTargetDuration(magicDuration);
                          setShowMagicPanel(false);
                          setMagicTopic('');
                        }
                      }
                    }}
                  >
                    Generate
                  </button>
                </div>
              </div>
            )}

            <textarea
              className="form-control url-input"
              style={{ flexGrow: 1, minHeight: '180px', fontFamily: activeTab === 'transcript' ? 'monospace' : 'inherit', border: '1px solid var(--glass-border)', borderRadius: 'var(--radius-md)', padding: '0.75rem', background: 'var(--bg-tertiary)' }}
              placeholder={activeTab === 'prompt'
                ? "Example: Create a 30-second promotional video about a futuristic coffee machine..."
                : "Example:\n[00:00] Welcome to the future of brewing.\n[00:05] Today we present our AI-powered espresso maker..."}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isProcessing}
            />
          </>
        ) : (
          <div className="flex-center" style={{ flexGrow: 1, minHeight: '220px', flexDirection: 'column' }}>
            {!audioFile ? (
              <div 
                className="empty-state" 
                style={{ width: '100%', cursor: 'pointer' }}
                onClick={() => audioInputRef.current?.click()}
              >
                <Upload size={40} className="text-secondary" />
                <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginTop: '10px' }}>Upload Audio or Voiceover</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>MP3, WAV, or M4A supported</p>
              </div>
            ) : (
              <div className="glass-card" style={{ width: '100%', padding: '20px', textAlign: 'center', borderStyle: 'solid' }}>
                <Music size={36} className="text-secondary" style={{ margin: '0 auto 12px' }} />
                <p style={{ fontWeight: 600, fontSize: '0.9rem', wordBreak: 'break-all' }}>{audioFile.name}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }} className="flex-center gap-sm justify-center">
                  <Clock size={12} /> {Math.floor(audioFile.duration / 60)}:{(audioFile.duration % 60).toString().padStart(2, '0')} min ({audioFile.duration}s)
                </p>
                <button 
                  type="button" 
                  className="btn btn-secondary flex-center" 
                  style={{ margin: '20px auto 0', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                  onClick={onClearAudio}
                >
                  <Trash2 size={16} /> Remove File
                </button>
              </div>
            )}
            <input 
              type="file" 
              ref={audioInputRef} 
              style={{ display: 'none' }} 
              accept="audio/*,video/*" // can also upload video files to extract audio
              onChange={handleFileChange}
            />
          </div>
        )}

        {/* Target Duration Configuration */}
        {activeTab !== 'media' && (
          <div className="form-group" style={{ marginTop: '12px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Target Duration: <strong>{targetDuration} seconds</strong></span>
            </label>
            <input
              type="range"
              min="10"
              max="300"
              step="5"
              value={targetDuration}
              onChange={(e) => setTargetDuration(parseInt(e.target.value))}
              disabled={isProcessing}
              style={{ 
                accentColor: 'var(--primary)', 
                background: 'rgba(255,255,255,0.05)', 
                height: '6px', 
                borderRadius: '3px',
                cursor: 'pointer',
                marginTop: '8px'
              }}
            />
          </div>
        )}

        {activeTab !== 'media' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
            <input
              type="checkbox"
              id="use-ai-analysis"
              checked={useAI}
              onChange={(e) => setUseAI(e.target.checked)}
              style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--accent-cyan)' }}
            />
            <label htmlFor="use-ai-analysis" style={{ fontSize: '0.82rem', color: 'var(--text-muted)', cursor: 'pointer', userSelect: 'none' }}>
              Use AI Script Analysis (requires OpenRouter Key)
            </label>
          </div>
        )}
        {activeTab !== 'media' && (
          <div className="form-group" style={{ marginTop: '12px', borderTop: '1px solid var(--glass-border)', paddingTop: '12px' }}>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '600', marginBottom: '8px', color: 'var(--text-primary)' }}>Video Aspect Ratio:</label>
            <div style={{ display: 'flex', gap: '1.25rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <input
                  type="radio"
                  name="orientation"
                  value="landscape"
                  checked={orientation === 'landscape'}
                  onChange={(e) => setOrientation(e.target.value)}
                  style={{ accentColor: 'var(--accent-cyan)', cursor: 'pointer' }}
                />
                Landscape (16:9)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <input
                  type="radio"
                  name="orientation"
                  value="portrait"
                  checked={orientation === 'portrait'}
                  onChange={(e) => setOrientation(e.target.value)}
                  style={{ accentColor: 'var(--accent-cyan)', cursor: 'pointer' }}
                />
                Portrait (9:16)
              </label>
            </div>
          </div>
        )}

        {activeTab !== 'media' && (
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '12px' }}
            disabled={isProcessing || !inputText.trim()}
          >
            <Sparkles size={18} />
            {isProcessing ? (processingStatus || 'Analyzing Content...') : 'Generate timed Storyboard'}
          </button>
        )}

        {activeTab === 'media' && audioFile && (
          <div style={{ width: '100%', marginTop: '16px' }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>
              * Now go to the "Prompt/Script" or "Transcript" tab to enter the text matching this audio, then click "Generate timed Storyboard". The timeline will automatically fit this voiceover's exact length.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%' }}
              onClick={() => setActiveTab('prompt')}
            >
              Go to Script Tab
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
