import React, { useState, useEffect, useRef } from 'react';
import { Settings, FolderOpen, Video, Moon, Sun, Monitor, AlertCircle, CheckCircle, Info, X, Layers, History, Wand2, Scissors, HelpCircle, LogOut, List, ShoppingCart, MessageCircle } from 'lucide-react';
import UrlInput from './components/UrlInput';
import VideoDetails from './components/VideoDetails';
import DownloadQueue from './components/DownloadQueue';
import DownloadHistory from './components/DownloadHistory';
import Login from './components/Login';
import BulkDownloader from './components/BulkDownloader';
import UnlockBulk from './components/UnlockBulk';
import Home from './components/Home';
import Dashboard from './components/Dashboard';
import './App.css';

// Set default API URL
const getApiUrl = () => {
  const host = window.location.host || 'localhost:8000';
  const protocol = window.location.protocol;
  return host.includes('5173') ? `${protocol}//localhost:8000` : `${protocol}//${host}`;
};

const API_BASE = getApiUrl();

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [activeTab, setActiveTab] = useState('downloader'); // Default directly to Downloader page!
  const [theme, setTheme] = useState('light'); // Enforce Light Theme (white/black only)
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showPromoPopup, setShowPromoPopup] = useState(false);
  const [isBulkUnlocked, setIsBulkUnlocked] = useState(localStorage.getItem('isBulkUnlocked') === 'true');

  // Location / Timezone check for price localization
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const isPakistan = tz.toLowerCase().includes("karachi") || tz.toLowerCase().includes("pakistan");
  const isUK = tz.toLowerCase().includes("london") || tz.toLowerCase().includes("europe");
  const priceText = isPakistan ? "Rs. 2,000" : (isUK ? "£100" : "$100");
  const whatsappUrl = `https://wa.me/923406439217?text=Hi%20let's%20download.online%2C%20I%20want%20to%20get%20the%20Auto%20Bulk%20Downloader%20%28Offline%29%20%2B%20Extension%20yearly%20bundle%20for%20${encodeURIComponent(priceText)}!`;

  // Synchronize body class for theme variables
  useEffect(() => {
    document.body.className = `theme-${theme}`;
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Session-based Yearly Promo Popup Trigger
  useEffect(() => {
    const dismissed = sessionStorage.getItem('promoDismissed');
    if (!dismissed) {
      const timer = setTimeout(() => {
        setShowPromoPopup(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const [inputLoading, setInputLoading] = useState(false);
  const [videoInfo, setVideoInfo] = useState(null);
  const [activeDownloads, setActiveDownloads] = useState({});
  const [historyList, setHistoryList] = useState([]);
  
  // Studio configuration settings
  const [settings, setSettings] = useState({
    download_dir: '',
    max_concurrent: '3',
    password: '',
    openrouter_api_key: '',
    pexels_api_key: '',
    pixabay_api_key: '',
    unsplash_api_key: ''
  });

  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);

  // Show Toast Helper
  const showToast = (message, type = 'info') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ message, type });
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Verify token on load or login as guest
  useEffect(() => {
    if (token) {
      verifySessionToken(token);
    } else {
      autoGuestLogin();
    }
  }, [token]);

  const autoGuestLogin = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'nebula123' })
      });
      if (res.ok) {
        const data = await res.json();
        setToken(data.token);
        localStorage.setItem('token', data.token);
        setIsAuthenticated(true);
        fetchHistory(data.token);
        fetchSettings(data.token);
      }
    } catch (err) {
      console.error('Failed to auto guest login:', err);
    }
  };

  const verifySessionToken = async (authToken) => {
    try {
      const res = await fetch(`${API_BASE}/api/verify-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: authToken })
      });
      if (res.ok) {
        setIsAuthenticated(true);
        fetchHistory(authToken);
        fetchSettings(authToken);
      } else {
        handleLogout();
      }
    } catch (err) {
      // Offline fallback: if server is unreachable, keep auth status if we have a token
      setIsAuthenticated(!!token);
    }
  };

  const handleLogin = (authToken) => {
    localStorage.setItem('token', authToken);
    setToken(authToken);
    setIsAuthenticated(true);
    showToast("let's download.online unlocked!", 'success');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('isBulkUnlocked');
    setToken('');
    setIsAuthenticated(false);
    setIsBulkUnlocked(false);
    showToast('Portal locked.', 'info');
  };

  const handleBulkUnlockSuccess = (buyerToken) => {
    localStorage.setItem('token', buyerToken);
    localStorage.setItem('isBulkUnlocked', 'true');
    setToken(buyerToken);
    setIsBulkUnlocked(true);
    fetchHistory(buyerToken);
    fetchSettings(buyerToken);
  };

  const fetchHistory = async (authToken = token) => {
    try {
      const res = await fetch(`${API_BASE}/api/downloads`, {
        headers: { 'X-Session-Token': authToken }
      });
      if (res.ok) {
        const data = await res.json();
        setHistoryList(data);
        
        // Also populate active downloads with anything currently processing in DB
        const downloadingItems = data.filter(item => ['queued', 'downloading', 'processing'].includes(item.status));
        setActiveDownloads(prev => {
          const updated = { ...prev };
          downloadingItems.forEach(item => {
            if (!updated[item.id]) {
              updated[item.id] = {
                id: item.id,
                percent: item.status === 'processing' ? 100 : 0,
                speed: '0B/s',
                eta: '00:00',
                status: item.status,
                downloaded_bytes: item.filesize || 0,
                total_bytes: item.filesize || 0,
                title: item.title,
                thumbnail: item.thumbnail
              };
            }
          });
          return updated;
        });
      }
    } catch (err) {
      console.error("Error fetching history:", err);
    }
  };

  const fetchSettings = async (authToken = token) => {
    try {
      const res = await fetch(`${API_BASE}/api/settings`, {
        headers: { 'X-Session-Token': authToken }
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch (err) {
      console.error("Error fetching settings:", err);
    }
  };

  // WebSocket Connection for real-time progress
  useEffect(() => {
    if (!isAuthenticated) return;

    let ws;
    const connectWS = () => {
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host || 'localhost:8000';
      const wsHost = host.includes('5173') ? 'localhost:8000' : host;
      
      ws = new WebSocket(`${wsProtocol}//${wsHost}/api/ws`);

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'progress') {
          setActiveDownloads(prev => {
            const updated = { ...prev };
            const currentItem = updated[data.download_id] || {};
            
            updated[data.download_id] = {
              ...currentItem,
              id: data.download_id,
              percent: data.percent,
              speed: data.speed,
              eta: data.eta,
              status: data.status,
              downloaded_bytes: data.downloaded_bytes,
              total_bytes: data.total_bytes,
            };

            if (['completed', 'failed', 'cancelled'].includes(data.status)) {
              fetchHistory();
              
              if (data.status === 'completed') {
                showToast(`Task completed successfully: ${currentItem.title || 'Video'}`, 'success');
              } else if (data.status === 'failed') {
                showToast(`Task failed: ${currentItem.title || 'Video'}`, 'error');
              }

              setTimeout(() => {
                setActiveDownloads(current => {
                  const next = { ...current };
                  delete next[data.download_id];
                  return next;
                });
              }, 4000);
            }

            return updated;
          });
        }
      };

      ws.onclose = () => {
        console.log('WebSocket closed. Attempting reconnect in 3s...');
        setTimeout(connectWS, 3000);
      };
      
      ws.onerror = (err) => {
        console.error('WebSocket error:', err);
      };
    };

    connectWS();

    return () => {
      if (ws) ws.close();
    };
  }, [isAuthenticated]);

  // Fetch video metadata
  const handleFetchInfo = async (url) => {
    setInputLoading(true);
    setVideoInfo(null);
    try {
      const res = await fetch(`${API_BASE}/api/info`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Session-Token': token
        },
        body: JSON.stringify({ url })
      });
      
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to extract video info.');
      }
      
      if (data.is_playlist) {
        showToast(`Playlist detected: "${data.title}" with ${data.entries_count} videos. Playlist downloading is not yet supported.`, 'info');
      } else {
        setVideoInfo(data);
        showToast('Video information retrieved!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setInputLoading(false);
    }
  };

  // Trigger download
  const handleDownload = async (format) => {
    if (!videoInfo) return;
    
    try {
      const tempId = 'temp-' + Date.now();
      setActiveDownloads(prev => ({
        ...prev,
        [tempId]: {
          id: tempId,
          percent: 0,
          speed: 'Queuing...',
          notes: 'Standard Downloader',
          eta: '--:--',
          status: 'queued',
          title: videoInfo.title,
          thumbnail: videoInfo.thumbnail
        }
      }));

      const res = await fetch(`${API_BASE}/api/download`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Session-Token': token
        },
        body: JSON.stringify({
          url: videoInfo.url,
          format: format,
          video_details: {
            title: videoInfo.title,
            thumbnail: videoInfo.thumbnail,
            channel: videoInfo.channel,
            duration: videoInfo.duration
          }
        })
      });

      const data = await res.json();
      
      setActiveDownloads(prev => {
        const next = { ...prev };
        delete next[tempId];
        if (res.ok && data.download_id) {
          next[data.download_id] = {
            id: data.download_id,
            percent: 0,
            speed: '0B/s',
            eta: '--:--',
            status: 'queued',
            title: videoInfo.title,
            thumbnail: videoInfo.thumbnail
          };
        }
        return next;
      });

      if (!res.ok) {
        throw new Error(data.detail || 'Failed to start download.');
      }

      showToast('Download started, check active queue!', 'success');
      setVideoInfo(null);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Cancel download
  const handleCancelDownload = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/api/downloads/${id}/cancel`, { 
        method: 'POST',
        headers: { 'X-Session-Token': token }
      });
      if (res.ok) {
        showToast('Task cancellation request sent.', 'info');
      } else {
        const data = await res.json();
        showToast(data.detail || 'Could not cancel task.', 'error');
      }
    } catch (err) {
      showToast('Error connecting to backend.', 'error');
    }
  };

  // Native Explorer folder open
  const handleOpenFolder = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/open-folder`, { 
        method: 'POST',
        headers: { 'X-Session-Token': token }
      });
      if (res.ok) {
        showToast('Opened downloads folder in File Explorer.', 'success');
      } else {
        showToast('Failed to open downloads folder.', 'error');
      }
    } catch (err) {
      showToast('Error connecting to backend.', 'error');
    }
  };

  const handleBrowseFolderSetting = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/browse-folder`, { 
        method: 'POST',
        headers: { 'X-Session-Token': token }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.folderpath) {
          handleSaveSettings('download_dir', data.folderpath);
        }
      }
    } catch (err) {
      showToast('Error opening directory dialog.', 'error');
    }
  };

  // Native media execution open
  const handlePlayFile = async (filepath) => {
    try {
      const res = await fetch(`${API_BASE}/api/open-file`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Session-Token': token
        },
        body: JSON.stringify({ filepath })
      });
      if (res.ok) {
        showToast('Opening media file...', 'success');
      } else {
        const data = await res.json();
        showToast(data.detail || 'Failed to play file.', 'error');
      }
    } catch (err) {
      showToast('Error opening file.', 'error');
    }
  };

  // Delete history item
  const handleDeleteHistory = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/api/downloads/${id}`, { 
        method: 'DELETE',
        headers: { 'X-Session-Token': token }
      });
      if (res.ok) {
        fetchHistory();
        showToast('Download record deleted.', 'info');
      }
    } catch (err) {
      showToast('Error deleting item.', 'error');
    }
  };

  // Save Settings
  const handleSaveSettings = async (key, val) => {
    try {
      const res = await fetch(`${API_BASE}/api/settings`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Session-Token': token
        },
        body: JSON.stringify({ key, value: val })
      });
      if (res.ok) {
        setSettings(prev => ({ ...prev, [key]: val }));
        showToast(`Setting ${key} saved successfully.`, 'success');
      }
    } catch (err) {
      showToast('Failed to update settings.', 'error');
    }
  };

  // Render Landing Page / Login Modal if not authenticated
  if (!isAuthenticated) {
    return (
      <div style={{ position: 'relative' }}>
        <Home onStartClick={() => setShowLoginModal(true)} />
        {showLoginModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(5, 2, 12, 0.85)', backdropFilter: 'blur(12px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 10000 }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '420px' }}>
              <button 
                onClick={() => setShowLoginModal(false)} 
                style={{ position: 'absolute', top: '24px', right: '24px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', zIndex: 10001 }}
                title="Back to Home"
              >
                <X size={20} />
              </button>
              <Login onLogin={(authToken) => {
                handleLogin(authToken);
                setShowLoginModal(false);
              }} />
            </div>
          </div>
        )}
        {toast && (
          <div className={`toast-banner toast-${toast.type}`}>
            <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>{toast.message}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="studio-dashboard">
      
      {/* Sidebar Navigation */}
      <aside className="studio-sidebar">
        <div className="brand" style={{ padding: '0.5rem 0.5rem 1.5rem 0.5rem', borderBottom: '1px solid var(--glass-border)' }}>
          <Video size={32} color="var(--accent-cyan)" className="spin-slow" />
          <div>
            <h1 className="brand-logo" style={{ fontSize: '1.15rem', whiteSpace: 'nowrap' }}>let's download.online</h1>
            <p className="brand-tagline" style={{ fontSize: '0.62rem', letterSpacing: '0.2px' }}>world fastest downloading tool</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <Layers size={18} />
            <span>Dashboard</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'downloader' ? 'active' : ''}`}
            onClick={() => setActiveTab('downloader')}
          >
            <Video size={18} />
            <span>Fast Downloader</span>
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'bulk' ? 'active' : ''}`}
            onClick={() => setActiveTab('bulk')}
          >
            <List size={18} />
            <span>Bulk Downloader</span>
          </button>

          <button 
            className={`nav-item ${activeTab === 'unlock_bulk' ? 'active' : ''}`}
            onClick={() => setActiveTab('unlock_bulk')}
          >
            <ShoppingCart size={18} />
            <span>Buy Extension & Bulk Access</span>
          </button>
          
        </nav>

        <div className="sidebar-footer">
          
          <button onClick={handleLogout} className="nav-item logout-btn" style={{ width: '100%', border: 'none', background: 'transparent' }}>
            <LogOut size={16} />
            <span>Lock Portal</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="studio-main-content">
        <header className="app-header" style={{ marginBottom: '2rem' }}>
          <div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: '700', textTransform: 'capitalize', fontFamily: 'Outfit' }}>
              {activeTab === 'dashboard' && 'Dashboard Overview'}
              {activeTab === 'downloader' && 'Fast Downloader'}
              {activeTab === 'bulk' && 'Bulk Downloader'}
              {activeTab === 'unlock_bulk' && 'Buy Extension & Bulk Access'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {activeTab === 'dashboard' && 'Overview of download statistics, premium unlock options, and guides.'}
              {activeTab === 'downloader' && 'Download high quality video and audio from Youtube and other sites.'}
              {activeTab === 'bulk' && 'Download multiple links in parallel queue using CSV, TXT or copy-paste lists.'}
              {activeTab === 'unlock_bulk' && `Get the Link Extractor extension or unlock Bulk features for ${priceText} a year.`}
            </p>
          </div>

          <div className="header-actions">
            <button onClick={handleOpenFolder} className="btn-icon" title="Open Downloads Folder">
              <FolderOpen size={20} />
            </button>
          </div>
        </header>

        <div className="tab-viewport" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <Dashboard 
              stats={{
                totalDownloads: historyList.length
              }}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {/* Downloader Tab */}
          {activeTab === 'downloader' && (
            <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              <UrlInput onSubmit={handleFetchInfo} isLoading={inputLoading} />
              {videoInfo && (
                <VideoDetails 
                  info={videoInfo} 
                  onDownload={handleDownload} 
                  isDownloading={false} 
                />
              )}
            </div>
          )}

          {/* Bulk Downloader Tab */}
          {activeTab === 'bulk' && (
            <BulkDownloader
              apiBase={API_BASE}
              token={token}
              showToast={showToast}
              isBulkUnlocked={isBulkUnlocked}
              onUnlockSuccess={handleBulkUnlockSuccess}
            />
          )}

          {/* Unlock Bulk Tab */}
          {activeTab === 'unlock_bulk' && (
            <UnlockBulk />
          )}

          {/* Queue & History List (Shown below active panel) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem', borderTop: '1px solid var(--glass-border)', paddingTop: '2.5rem' }}>
              <DownloadQueue queue={activeDownloads} onCancel={handleCancelDownload} />
              <DownloadHistory 
                historyList={historyList} 
                onPlay={handlePlayFile}
                onOpenFolder={handleOpenFolder}
                onDelete={handleDeleteHistory}
                token={token}
              />
            </div>

        </div>
      </main>

      {/* Yearly Bundle Promo Popup */}
      {showPromoPopup && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.4)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 20000 }} className="fade-in">
          <div className="glass-panel" style={{ width: '90%', maxWidth: '480px', padding: '2.5rem', textAlign: 'center', border: '1px solid #eaeaea', display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'relative', background: '#ffffff', color: '#000000', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
            <button 
              onClick={() => {
                setShowPromoPopup(false);
                sessionStorage.setItem('promoDismissed', 'true');
              }} 
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: '#000000', cursor: 'pointer', fontSize: '1.25rem', fontWeight: 'bold' }}
              title="Close"
            >
              &times;
            </button>

            <span style={{ fontSize: '0.65rem', background: '#000000', color: '#ffffff', padding: '4px 10px', borderRadius: '10px', fontWeight: '800', width: 'fit-content', alignSelf: 'center', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Special Yearly Bundle
            </span>

            <h3 style={{ fontSize: '1.5rem', fontWeight: '800', fontFamily: 'Outfit', margin: 0, color: '#000000' }}>
              Auto Bulk Downloader (Offline) + Extension
            </h3>

            <p style={{ fontSize: '0.85rem', color: '#555555', lineHeight: '1.5', margin: 0 }}>
              Get our advanced Offline Bulk Downloader app combined with the Link Extractor extension for just <strong>{priceText} for a year</strong>. Extract and download bulk files seamlessly!
            </p>

            <div style={{ background: '#f9f9f9', padding: '0.85rem', borderRadius: '8px', border: '1px solid #eaeaea' }}>
              <span style={{ fontSize: '0.7rem', color: '#666666', display: 'block' }}>Bundle Offer</span>
              <strong style={{ fontSize: '1.4rem', color: '#000000' }}>{priceText} / Year</strong>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
              <a 
                href={whatsappUrl}
                target="_blank" 
                rel="noopener noreferrer" 
                className="btn btn-primary flex-center"
                style={{ width: '100%', padding: '0.8rem', textDecoration: 'none', background: '#000000', border: 'none', color: '#ffffff', fontWeight: '700', fontSize: '0.9rem', gap: '6px' }}
              >
                <MessageCircle size={16} /> Get Bundle via WhatsApp
              </a>
              <button 
                onClick={() => {
                  setShowPromoPopup(false);
                  sessionStorage.setItem('promoDismissed', 'true');
                }} 
                className="btn btn-secondary"
                style={{ width: '100%', padding: '0.8rem', fontSize: '0.9rem', border: '1px solid #000000', background: 'transparent', color: '#000000', fontWeight: '600' }}
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`toast-banner toast-${toast.type}`}>
          {toast.type === 'success' && <CheckCircle size={18} color="var(--color-success)" />}
          {toast.type === 'error' && <AlertCircle size={18} color="var(--color-error)" />}
          {toast.type === 'info' && <Info size={18} color="var(--color-info)" />}
          <span style={{ fontSize: '0.85rem', fontWeight: '500' }}>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
