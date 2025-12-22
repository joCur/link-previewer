import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="home">
      <section className="hero">
        <h1>Link Previewer API</h1>
        <p>Extract metadata from any URL for rich link previews</p>
        {user ? (
          <Link to="/dashboard" className="btn btn-primary btn-large">
            Go to Dashboard
          </Link>
        ) : (
          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary btn-large">
              Get Started
            </Link>
            <Link to="/login" className="btn btn-outline btn-large">
              Login
            </Link>
          </div>
        )}
      </section>

      <section className="features">
        <h2>Features</h2>
        <div className="features-grid">
          <div className="feature-card">
            <h3>Rich Metadata</h3>
            <p>Extract OpenGraph, Twitter Cards, JSON-LD, and standard meta tags from any URL.</p>
          </div>
          <div className="feature-card">
            <h3>Custom Selectors</h3>
            <p>Use CSS selectors to extract specific content from pages beyond standard meta tags.</p>
          </div>
          <div className="feature-card">
            <h3>Fast & Cached</h3>
            <p>Results are cached for quick responses. Skip cache when you need fresh data.</p>
          </div>
          <div className="feature-card">
            <h3>Simple API</h3>
            <p>One endpoint, one API key. Easy to integrate into any application.</p>
          </div>
        </div>
      </section>

      <section className="api-docs">
        <h2>Quick Start</h2>
        <div className="code-block">
          <pre>{`curl -X POST "http://localhost:8000/api/metadata" \\
  -H "X-API-Key: your_api_key" \\
  -H "Content-Type: application/json" \\
  -d '{"url": "https://example.com"}'`}</pre>
        </div>
        <div className="code-block">
          <h4>Response</h4>
          <pre>{`{
  "url": "https://example.com",
  "standard": {
    "title": "Example Domain",
    "description": "...",
    "favicon": "https://example.com/favicon.ico"
  },
  "opengraph": {
    "title": "Example Domain",
    "description": "...",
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
