import React, { useState, useEffect } from 'react';
import { Download, Layers, ShoppingCart, Info, ExternalLink } from 'lucide-react';

export default function Dashboard({ stats, onNavigate }) {
  // Live ticking counter state starting at 2,485,910 downloads
  const [mockDownloads, setMockDownloads] = useState(() => {
    const saved = localStorage.getItem('mock_downloads_count');
    return saved ? parseInt(saved, 10) : 2485910;
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setMockDownloads(prev => {
        const next = prev + Math.floor(Math.random() * 2) + 1;
        localStorage.setItem('mock_downloads_count', next.toString());
        return next;
      });
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const formatNumber = (num) => {
    return num.toLocaleString();
  };

  const cards = [
    {
      title: 'Your Session Downloads',
      value: stats.totalDownloads || 0,
      icon: <Download size={24} style={{ color: '#000000' }} />,
      desc: 'Active downloads in this workspace',
      action: 'downloader'
    },
    {
      title: 'Bulk Downloader',
      value: 'Premium',
      icon: <Layers size={24} style={{ color: '#000000' }} />,
      desc: 'Locked (Requires Rs. 2,000 / Year)',
      action: 'bulk'
    },
    {
      title: 'Browser Extension',
      value: 'Available',
      icon: <ShoppingCart size={24} style={{ color: '#000000' }} />,
      desc: 'Scrape directory media urls',
      action: 'unlock_bulk'
    }
  ];

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      <style>{`
        @keyframes textPulse {
          0% { opacity: 0.8; letter-spacing: 0.5px; }
          50% { opacity: 1; letter-spacing: 1px; text-shadow: 0 0 10px rgba(0,0,0,0.05); }
          100% { opacity: 0.8; letter-spacing: 0.5px; }
        }
        .animated-trust-line {
          animation: textPulse 4s ease-in-out infinite;
          font-weight: 700;
          text-transform: uppercase;
        }
        @keyframes livePulse {
          0% { opacity: 0.3; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.1); }
          100% { opacity: 0.3; transform: scale(0.9); }
        }
        .live-dot {
          width: 8px;
          height: 8px;
          background-color: #000000;
          border-radius: 50%;
          display: inline-block;
          animation: livePulse 1.5s infinite ease-in-out;
        }
      `}</style>

      {/* Trust & Live Counter Banner */}
      <div className="glass-panel" style={{ padding: '3rem 2rem', textAlign: 'center', background: '#ffffff', color: '#000000', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '1.25rem', alignItems: 'center' }}>
        
        {/* Animated Trust Line */}
        <span 
          className="animated-trust-line"
          style={{ fontSize: '0.8rem', background: '#000000', color: '#ffffff', padding: '6px 16px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <span className="live-dot" style={{ backgroundColor: '#ffffff' }} /> Trusted by over 1,000,000+ creators worldwide
        </span>

        <div>
          <h2 style={{ fontSize: '2.8rem', fontWeight: '900', fontFamily: 'Outfit', letterSpacing: '-1px', margin: 0, lineHeight: 1.1 }}>
            {formatNumber(mockDownloads)}
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#666666', fontWeight: '600', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <span className="live-dot" /> Total Files Downloaded Worldwide (Live)
          </p>
        </div>
      </div>

      {/* Stat Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
        {cards.map((c, i) => (
          <div 
            key={i} 
            className="glass-panel float-hover" 
            style={{ 
              padding: '1.75rem', 
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              background: '#ffffff',
              color: '#000000',
              border: '1px solid var(--glass-border)'
            }}
            onClick={() => onNavigate(c.action)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#666666' }}>{c.title}</span>
              {c.icon}
            </div>
            <div>
              <h3 style={{ fontSize: '1.8rem', fontWeight: '800', fontFamily: 'Outfit', color: '#000000', margin: 0 }}>
                {c.value}
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#888888', marginTop: '0.25rem', margin: 0 }}>{c.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Info Notice card */}
      <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem', border: '1px solid var(--glass-border)' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'Outfit', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Info size={20} /> let's download.online
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
          Download single links instantly or queue lists of URLs in parallel. Use the **Fast Downloader** tab for standard links or upgrade to the **Bulk Downloader** to unlock complete multi-threaded downloading features.
        </p>
        <button 
          onClick={() => onNavigate('downloader')} 
          className="btn btn-primary"
          style={{ width: 'fit-content', padding: '0.6rem 1.5rem', background: '#000000', color: '#ffffff', border: 'none', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          Open Fast Downloader <ExternalLink size={14} />
        </button>
      </div>

    </div>
  );
}
