import React from 'react';
import { ShoppingCart, MessageCircle, ShieldCheck, Zap, Globe, Sparkles } from 'lucide-react';

export default function UnlockBulk() {
  const whatsappNumber = '923406439217'; // International format

  // Location / Timezone check for price localization
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const isPakistan = tz.toLowerCase().includes("karachi") || tz.toLowerCase().includes("pakistan");
  const isUK = tz.toLowerCase().includes("london") || tz.toLowerCase().includes("europe");
  const priceText = isPakistan ? "Rs. 2,000" : (isUK ? "£100" : "$100");
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=Hi%20let's%20download.online%2C%20I%20want%20to%20buy%20the%20Link%20Extractor%20extension%20or%20unlock%20Bulk%20Downloader%20yearly%20access%20for%20${encodeURIComponent(priceText)}!`;

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '2.5rem' }} className="fade-in">
      
      {/* Promo Banner */}
      <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', background: 'radial-gradient(circle at top right, rgba(255, 255, 255, 0.05), transparent)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-10px', right: '-10px', opacity: 0.1 }}>
          <ShoppingCart size={200} style={{ color: 'var(--accent-cyan)' }} />
        </div>
        <span style={{ fontSize: '0.75rem', background: 'var(--accent-gradient)', padding: '4px 12px', borderRadius: '12px', color: '#000', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>
          Exclusive Yearly Offer
        </span>
        <h2 style={{ fontSize: '2.25rem', fontWeight: '800', fontFamily: 'Outfit', marginTop: '1rem', marginBottom: '0.75rem', lineHeight: '1.2' }}>
          Power Up Your Duplication & Media Extraction
        </h2>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', maxWidth: '620px', margin: '0 auto' }}>
          Get the tools you need to scrape web directories and download bulk files instantly. Fast, unlimited yearly access.
        </p>
      </div>

      {/* Product Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        
        {/* Product 1: Extension */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid var(--glass-border)', position: 'relative' }}>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)', fontWeight: '700', textTransform: 'uppercase' }}>Browser Tool</span>
            <h3 style={{ fontSize: '1.4rem', fontWeight: '700', margin: '0.25rem 0 0.5rem 0', fontFamily: 'Outfit' }}>
              Link Extractor Extension
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              Extract all video, image, audio, and media URLs from any webpage or directory in one click. Fully compatible with Chrome, Brave, and Edge.
            </p>
          </div>

          <div style={{ background: 'var(--bg-tertiary)', padding: '1rem 1.25rem', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block' }}>Yearly price</span>
              <span style={{ fontSize: '1.5rem', fontWeight: '800', color: '#fff', fontFamily: 'Outfit' }}>{priceText}</span>
            </div>
            <span style={{ fontSize: '0.68rem', background: 'rgba(255, 255, 255, 0.1)', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontWeight: '600' }}>
              1 YEAR ACCESS
            </span>
          </div>

          <ul style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.6rem', paddingLeft: '1.1rem', margin: 0 }}>
            <li>Scrape bulk image & video links instantly</li>
            <li>Skip duplicate URLs automatically</li>
            <li>Clean lists and export as CSV / TXT</li>
            <li>Direct integration with Bulk Downloader</li>
          </ul>

          <a 
            href={whatsappUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="btn btn-primary flex-center"
            style={{ width: '100%', padding: '0.75rem', gap: '0.5rem', textDecoration: 'none', background: '#000000', border: 'none', color: '#ffffff', fontWeight: '700', marginTop: 'auto' }}
          >
            <MessageCircle size={16} /> Buy Extension
          </a>
        </div>

        {/* Product 2: Unlimited Bulk Downloader access */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '2px solid var(--accent-cyan)', boxShadow: 'var(--text-glow)', position: 'relative' }}>
          <div style={{ position: 'absolute', top: '12px', right: '16px' }}>
            <span style={{ fontSize: '0.65rem', background: 'var(--accent-gradient)', padding: '2px 8px', borderRadius: '4px', color: '#fff', fontWeight: '700' }}>POPULAR</span>
          </div>
          
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)', fontWeight: '700', textTransform: 'uppercase' }}>Software Access</span>
            <h3 style={{ fontSize: '1.4rem', fontWeight: '700', margin: '0.25rem 0 0.5rem 0', fontFamily: 'Outfit' }}>
              Unlimited Bulk Downloader
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              Unlock full high-speed access to the Fast Downloader & Bulk Downloader tools. Queue thousands of links with no timeouts or concurrency limits.
            </p>
          </div>

          <div style={{ background: 'var(--bg-tertiary)', padding: '1rem 1.25rem', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block' }}>Yearly license</span>
              <span style={{ fontSize: '1.5rem', fontWeight: '800', color: '#fff', fontFamily: 'Outfit' }}>{priceText}</span>
            </div>
            <span style={{ fontSize: '0.68rem', background: 'rgba(255, 255, 255, 0.1)', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontWeight: '600' }}>
              1 YEAR ACCESS
            </span>
          </div>

          <ul style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.6rem', paddingLeft: '1.1rem', margin: 0 }}>
            <li>Full Fast & Bulk Downloader unlock</li>
            <li>Allocate individual user accounts</li>
            <li>No ads or speed throttling</li>
            <li>24/7 dedicated support via WhatsApp</li>
          </ul>

          <a 
            href={whatsappUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="btn btn-primary flex-center"
            style={{ width: '100%', padding: '0.75rem', gap: '0.5rem', textDecoration: 'none', background: '#000000', border: 'none', color: '#ffffff', fontWeight: '700', marginTop: 'auto' }}
          >
            <MessageCircle size={16} /> Unlock Bulk Access
          </a>
        </div>

      </div>

      {/* WhatsApp contact banner */}
      <div className="glass-panel" style={{ padding: '1.75rem 2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', border: '1px solid rgba(16, 185, 129, 0.2)', background: 'rgba(16, 185, 129, 0.02)' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MessageCircle size={22} style={{ color: '#10b981' }} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '700' }}>Buy & Get Instant Access</h4>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Send a message on WhatsApp: <strong>0340-6439217</strong> for direct activation.
            </p>
          </div>
        </div>
        
        <a 
          href="https://wa.me/923406439217" 
          target="_blank" 
          rel="noopener noreferrer" 
          className="btn btn-primary"
          style={{ background: '#10b981', border: 'none', color: '#fff', padding: '0.6rem 1.5rem', display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', fontWeight: '600', fontSize: '0.85rem' }}
        >
          <MessageCircle size={16} /> Chat on WhatsApp
        </a>
      </div>

    </div>
  );
}
