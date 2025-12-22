import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-badge">Developer API</div>
        <h1>Link Previewer API</h1>
        <p>Extract rich metadata from any URL. OpenGraph, Twitter Cards, JSON-LD, and custom selectors - all in one powerful API.</p>
        {user ? (
          <Link to="/dashboard" className="btn btn-primary btn-large">
            Go to Dashboard
          </Link>
        ) : (
          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary btn-large">
              Get Started Free
            </Link>
            <Link to="/login" className="btn btn-outline btn-large">
              Sign In
            </Link>
          </div>
        )}
      </section>

      <section className="features">
        <h2>Features</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M7 7h10M7 12h10M7 17h6" strokeLinecap="round"/>
                <rect x="3" y="3" width="18" height="18" rx="2"/>
              </svg>
            </div>
            <h3>Rich Metadata</h3>
            <p>Extract OpenGraph, Twitter Cards, JSON-LD, and standard meta tags from any URL with a single API call.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 3v18M3 12h18" strokeLinecap="round"/>
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 3a9 9 0 019 9M12 3a9 9 0 00-9 9" strokeDasharray="2 2"/>
              </svg>
            </div>
            <h3>Custom Selectors</h3>
            <p>Use CSS selectors to extract specific content from pages beyond standard meta tags. Get exactly what you need.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <h3>Fast & Cached</h3>
            <p>Results are intelligently cached for lightning-fast responses. Skip cache when you need fresh data.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M15 7h3a2 2 0 012 2v9a2 2 0 01-2 2H6a2 2 0 01-2-2V9a2 2 0 012-2h3"/>
                <path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2"/>
                <path d="M12 12v4M10 14h4" strokeLinecap="round"/>
              </svg>
            </div>
            <h3>Simple API</h3>
            <p>One endpoint, one API key. Easy to integrate into any application in minutes, not hours.</p>
          </div>
        </div>
      </section>

      <section className="api-docs">
        <h2>Quick Start</h2>
        <div className="code-block">
          <div className="code-header">
            <span className="code-lang">bash</span>
            <span className="code-label">Request</span>
          </div>
          <pre>{`curl -X POST "https://api.linkpreviewer.dev/api/metadata" \\
  -H "X-API-Key: your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{"url": "https://example.com"}'`}</pre>
        </div>
        <div className="code-block">
          <div className="code-header">
            <span className="code-lang">json</span>
            <span className="code-label">Response</span>
          </div>
          <pre>{`{
  "url": "https://example.com",
  "standard": {
    "title": "Example Domain",
    "description": "This domain is for examples...",
    "favicon": "https://example.com/favicon.ico"
  },
  "opengraph": {
    "title": "Example Domain",
    "description": "This domain is for examples...",
    "image": "https://example.com/og-image.png"
  },
  "twitter": { ... },
  "json_ld": [ ... ],
  "cached": false
}`}</pre>
        </div>
      </section>
    </div>
  );
}
