import React, { useState } from 'react';
import { Video, Wand2, Scissors, Shield, Zap, Globe, MessageSquare, BookOpen, Layers, List, ShoppingCart } from 'lucide-react';

export default function Home({ onStartClick }) {
  const [activeTab, setActiveTab] = useState('features'); // 'features', 'pricing', 'terms', 'contact'
  
  // Contact Form States
  const [contactSent, setContactSent] = useState(false);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!email || !msg) return;
    setContactSent(true);
    setTimeout(() => {
      setContactSent(false);
      setEmail('');
      setMsg('');
    }, 3000);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      
      {/* Landing Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem 3rem', borderBottom: '1px solid var(--glass-border)', backdropFilter: 'blur(16px)', position: 'sticky', top: 0, zIndex: 1000, background: 'var(--glass-bg)' }}>
        <div className="brand" style={{ gap: '0.6rem' }}>
          <Video size={28} color="var(--accent-cyan)" className="spin-slow" />
          <h1 className="brand-logo" style={{ fontSize: '1.35rem', margin: 0 }}>let's download.online</h1>
        </div>
        <nav style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
          <button 
            onClick={() => setActiveTab('features')} 
            style={{ background: 'transparent', border: 'none', color: activeTab === 'features' ? 'var(--accent-cyan)' : 'var(--text-muted)', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem' }}
          >
            Features
          </button>
          <button 
            onClick={() => setActiveTab('pricing')} 
            style={{ background: 'transparent', border: 'none', color: activeTab === 'pricing' ? 'var(--accent-cyan)' : 'var(--text-muted)', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem' }}
          >
            Pricing
          </button>
          <button 
            onClick={() => setActiveTab('terms')} 
            style={{ background: 'transparent', border: 'none', color: activeTab === 'terms' ? 'var(--accent-cyan)' : 'var(--text-muted)', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem' }}
          >
            Terms & Policy
          </button>
          <button 
            onClick={() => setActiveTab('contact')} 
            style={{ background: 'transparent', border: 'none', color: activeTab === 'contact' ? 'var(--accent-cyan)' : 'var(--text-muted)', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem' }}
          >
            Contact
          </button>
          <button onClick={onStartClick} className="btn btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}>
            Access Studio
          </button>
        </nav>
      </header>

      {/* Main Content Sections */}
      <main style={{ flex: 1, padding: '3rem 2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
        
        {activeTab === 'features' && (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '4rem' }}>
            
            {/* Hero Section */}
            <section style={{ textAlign: 'center', padding: '3rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
              <h2 style={{ fontSize: '3rem', fontWeight: '800', fontFamily: 'Outfit', lineHeight: '1.2', background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', maxWidth: '900px' }}>
                let's download.online — world fastest downloading tool
              </h2>
              <p style={{ fontSize: '1.15rem', color: 'var(--text-muted)', maxWidth: '680px', lineHeight: '1.6', margin: '0 auto' }}>
                Download single links instantly or queue thousands of URLs in parallel with our premium extension.
              </p>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button onClick={onStartClick} className="btn btn-primary" style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}>
                  Get Access Now
                </button>
                <button onClick={onStartClick} className="btn btn-secondary" style={{ padding: '0.85rem 2rem', fontSize: '1rem' }}>
                  Fast Downloader
                </button>
              </div>
            </section>

            {/* Core Tools Showcase */}
            <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
              <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(0, 242, 254, 0.1)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center' }}>
                  <Zap size={24} style={{ color: '#00f2fe' }} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'Outfit' }}>Fast Downloader</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                  Paste direct media links to download video and audio assets instantly with real-time speed logs.
                </p>
              </div>

              <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(121, 40, 202, 0.1)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center' }}>
                  <List size={24} style={{ color: '#7928ca' }} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'Outfit' }}>Bulk Downloader</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                  Load files or paste lists of URLs to queue hundreds of media links for parallel high-speed downloads.
                </p>
              </div>

              <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(0, 242, 254, 0.1)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center' }}>
                  <ShoppingCart size={24} style={{ color: '#00f2fe' }} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'Outfit' }}>Link Extractor Extension</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                  Buy our premium Chrome/Brave extension for only <b>Rs. 2,000 for lifetime</b> to scrape bulk links instantly!
                </p>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'pricing' && (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem', alignItems: 'center' }}>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ fontSize: '2.25rem', fontWeight: '800', fontFamily: 'Outfit', marginBottom: '0.5rem' }}>Simple, Flat Pricing Plans</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Access all features from your browser with no hidden costs.</p>
            </div>
            
            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', justifyContent: 'center', width: '100%', marginTop: '1.5rem' }}>
              
              {/* Free Plan */}
              <div className="glass-panel" style={{ padding: '2.5rem', width: '320px', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--glass-border)' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Starter Plan</h3>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Free for personal testing</p>
                </div>
                <div>
                  <span style={{ fontSize: '2rem', fontWeight: '800', fontFamily: 'Outfit' }}>$0</span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}> / month</span>
                </div>
                <ul style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingLeft: '1.2rem' }}>
                  <li>Direct Fast Downloader</li>
                  <li>Local Script Splitter</li>
                  <li>Standard 1080p Crop</li>
                  <li>Local SQLite History</li>
                </ul>
                <button onClick={onStartClick} className="btn btn-secondary" style={{ marginTop: 'auto' }}>Get Started</button>
              </div>

              {/* Pro Plan */}
              <div className="glass-panel" style={{ padding: '2.5rem', width: '320px', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '2px solid var(--accent-cyan)', boxShadow: 'var(--text-glow)' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    Pro Studio 
                    <span style={{ fontSize: '0.65rem', background: 'var(--accent-gradient)', padding: '2px 6px', borderRadius: '4px', color: '#fff' }}>POPULAR</span>
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>For video editors & creators</p>
                </div>
                <div>
                  <span style={{ fontSize: '2rem', fontWeight: '800', fontFamily: 'Outfit' }}>$19</span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}> / month</span>
                </div>
                <ul style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingLeft: '1.2rem' }}>
                  <li>Unlimited Bulk Downloader</li>
                  <li>AI Image Upscaler (2x, 4x, 8x Lanczos)</li>
                  <li>AI Video Upscaler (1080p, 4K resolution)</li>
                  <li>Interactive Division Comparison Slider</li>
                </ul>
                <button onClick={onStartClick} className="btn btn-primary" style={{ marginTop: 'auto' }}>Go Pro</button>
              </div>

            </div>
          </div>
        )}

        {activeTab === 'terms' && (
          <div className="fade-in glass-panel" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: '800', fontFamily: 'Outfit', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Shield size={26} color="var(--accent-cyan)" /> Terms of Use & Copyright Policy
            </h2>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: '1.7', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <p>
                <strong>1. Permitted Media Use:</strong> The media downloader and upscaler tools served on schoolsit.pk are intended solely for downloading media that the user owns, has explicit permission to download, or which is hosted on public copyright-free platforms (such as stock video channels, public APIs, and open archive repositories).
              </p>
              <p>
                <strong>2. Copyright Compliance:</strong> We do not bypass Digital Rights Management (DRM), private access restrictions, security tokens, or paywalled media. Any utilization of the downloader tool for illegal duplication of protected copyright content is strictly prohibited.
              </p>
              <p>
                <strong>3. AI Processing:</strong> Upscaled assets processed via schoolsit.pk are handled locally on your machine. We do not store or transmit your raw media files to external servers.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="fade-in glass-panel" style={{ padding: '2.5rem', maxWidth: '600px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: '800', fontFamily: 'Outfit', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={26} color="var(--accent-cyan)" /> Contact Support
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Have questions about schoolsit.pk, API integrations, or hosting setups? Leave a message below.
            </p>
            {contactSent ? (
              <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#a7f3d0', padding: '1rem', borderRadius: '8px', border: '1px solid #10b981', textAlign: 'center', fontWeight: '600' }}>
                Message sent successfully! We will get back to you shortly.
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Your Email</label>
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="setting-input" 
                    placeholder="name@domain.com"
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '600' }}>Message</label>
                  <textarea 
                    required
                    rows="5"
                    value={msg}
                    onChange={(e) => setMsg(e.target.value)}
                    className="setting-input" 
                    style={{ resize: 'none' }}
                    placeholder="Enter your message or questions here..."
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Submit Message
                </button>
              </form>
            )}
          </div>
        )}

      </main>

      {/* Landing Footer */}
      <footer style={{ borderTop: '1px solid var(--glass-border)', padding: '1.5rem 3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        <span>© 2026 schoolsit.pk. All rights reserved.</span>
        <div style={{ display: 'flex', gap: '1.5rem' }}>
          <button onClick={() => setActiveTab('terms')} style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}>Terms of Service</button>
          <button onClick={() => setActiveTab('contact')} style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}>Contact</button>
        </div>
      </footer>

    </div>
  );
}
