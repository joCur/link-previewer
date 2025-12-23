import { useState, useEffect, useMemo } from 'react';
import { apiKeysApi, metadataApi } from '../api/client';

// Use current origin for cURL command display (so users can copy working commands)
const API_URL = import.meta.env.VITE_API_URL || window.location.origin;

function isValidImageUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function Playground() {
  const [apiKeys, setApiKeys] = useState([]);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [url, setUrl] = useState('');
  const [includeJsonLd, setIncludeJsonLd] = useState(true);
  const [skipCache, setSkipCache] = useState(false);
  const [customSelectors, setCustomSelectors] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const curlCommand = useMemo(() => {
    const body = {
      url: url || 'https://example.com',
      include_json_ld: includeJsonLd,
      skip_cache: skipCache,
    };

    if (customSelectors.trim()) {
      try {
        const parsed = JSON.parse(customSelectors);
        if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
          body.custom_selectors = parsed;
        }
      } catch {
        // Invalid JSON, skip custom_selectors
      }
    }

    const apiKey = apiKeyInput || 'YOUR_API_KEY';
    const jsonBody = JSON.stringify(body, null, 2);
    // Escape single quotes for shell safety: ' -> '\''
    const escapedJson = jsonBody.replace(/'/g, "'\\''");

    return `curl -X POST '${API_URL}/api/metadata' \\
  -H 'Content-Type: application/json' \\
  -H 'X-API-Key: ${apiKey}' \\
  -d '${escapedJson}'`;
  }, [url, apiKeyInput, includeJsonLd, skipCache, customSelectors]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(curlCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = curlCommand;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  useEffect(() => {
    apiKeysApi.list()
      .then((res) => setApiKeys(res.data))
      .catch(() => setError('Failed to load API keys'));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!apiKeyInput) {
      setError('Please enter your full API key');
      return;
    }

    setLoading(true);

    try {
      let parsedSelectors = null;
      if (customSelectors.trim()) {
        try {
          const parsed = JSON.parse(customSelectors);
          if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            setError('Custom selectors must be a JSON object');
            setLoading(false);
            return;
          }
          parsedSelectors = parsed;
        } catch {
          setError('Invalid JSON for custom selectors');
          setLoading(false);
          return;
        }
      }

      const res = await metadataApi.extract(apiKeyInput, url, {
        include_json_ld: includeJsonLd,
        skip_cache: skipCache,
        custom_selectors: parsedSelectors,
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to extract metadata');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="playground">
      <div className="playground-header">
        <div>
          <h1>API Playground</h1>
          <p>Test the metadata extraction API with your API key in real-time.</p>
        </div>
      </div>

      <div className="playground-grid">
        <div className="playground-form">
          <div className="card-header">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="24" height="24">
              <path d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h2>Request</h2>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="apiKeyInput">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16" style={{ verticalAlign: 'middle', marginRight: '6px' }}>
                  <path d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                API Key
              </label>
              <input
                type="password"
                id="apiKeyInput"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Paste your full API key here"
                required
              />
              <small>
                Your keys: {apiKeys.length > 0
                  ? apiKeys.map(k => k.key_prefix + '...').join(', ')
                  : 'No keys found'}
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="url">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16" style={{ verticalAlign: 'middle', marginRight: '6px' }}>
                  <path d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                URL to Extract
              </label>
              <input
                type="url"
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                required
              />
            </div>

            <div className="form-options">
              <div className="form-group checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={includeJsonLd}
                    onChange={(e) => setIncludeJsonLd(e.target.checked)}
                  />
                  <span className="checkbox-label">Include JSON-LD data</span>
                </label>
              </div>

              <div className="form-group checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={skipCache}
                    onChange={(e) => setSkipCache(e.target.checked)}
                  />
                  <span className="checkbox-label">Skip cache (fetch fresh)</span>
                </label>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="customSelectors">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16" style={{ verticalAlign: 'middle', marginRight: '6px' }}>
                  <path d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Custom CSS Selectors (JSON)
              </label>
              <textarea
                id="customSelectors"
                value={customSelectors}
                onChange={(e) => setCustomSelectors(e.target.value)}
                placeholder='{"price": ".product-price", "rating": "[data-rating]"}'
                rows={3}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-large" disabled={loading}>
              {loading ? (
                <>
                  <span className="btn-spinner"></span>
                  Extracting...
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                    <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Extract Metadata
                </>
              )}
            </button>
          </form>

          {error && <div className="error-message" style={{ marginTop: 'var(--space-4)' }}>{error}</div>}
        </div>

        <div className="playground-result">
          <div className="card-header">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="24" height="24">
              <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h2>Response</h2>
            {result && (
              <span className={`status-badge ${result.cached ? 'cached' : 'fresh'}`}>
                {result.cached ? 'Cached' : 'Fresh'}
              </span>
            )}
          </div>

          <div className="curl-section">
            <div className="curl-header">
              <h3>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
                  <path d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                cURL Command
              </h3>
              <button
                type="button"
                className={`btn btn-small ${copied ? 'btn-success' : 'btn-outline'}`}
                onClick={handleCopy}
              >
                {copied ? (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Copied!
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Copy
                  </>
                )}
              </button>
            </div>
            <pre className="curl-code">{curlCommand}</pre>
          </div>

          {result ? (
            <div className="result-content">
              {result.error && (
                <div className="error-message">Error: {result.error}</div>
              )}

              <div className="result-section">
                <h3>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
                    <path d="M7 7h10M7 12h10M7 17h6" strokeLinecap="round"/>
                    <rect x="3" y="3" width="18" height="18" rx="2"/>
                  </svg>
                  Standard Metadata
                </h3>
                <dl>
                  <dt>Title</dt>
                  <dd>{result.standard?.title || <span className="no-data">Not found</span>}</dd>
                  <dt>Description</dt>
                  <dd>{result.standard?.description || <span className="no-data">Not found</span>}</dd>
                  <dt>Author</dt>
                  <dd>{result.standard?.author || <span className="no-data">Not found</span>}</dd>
                  <dt>Keywords</dt>
                  <dd>{result.standard?.keywords || <span className="no-data">Not found</span>}</dd>
                  <dt>Favicon</dt>
                  <dd>
                    {isValidImageUrl(result.standard?.favicon) && (
                      <img src={result.standard.favicon} alt="favicon" className="favicon" />
                    )}
                    {result.standard?.favicon || <span className="no-data">Not found</span>}
                  </dd>
                </dl>
              </div>

              <div className="result-section">
                <h3>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
                    <path d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  OpenGraph
                </h3>
                <dl>
                  <dt>Title</dt>
                  <dd>{result.opengraph?.title || <span className="no-data">Not found</span>}</dd>
                  <dt>Description</dt>
                  <dd>{result.opengraph?.description || <span className="no-data">Not found</span>}</dd>
                  <dt>Site Name</dt>
                  <dd>{result.opengraph?.site_name || <span className="no-data">Not found</span>}</dd>
                  <dt>Type</dt>
                  <dd>{result.opengraph?.type || <span className="no-data">Not found</span>}</dd>
                  {isValidImageUrl(result.opengraph?.image) && (
                    <>
                      <dt>Image</dt>
                      <dd>
                        <img src={result.opengraph.image} alt="og:image" className="preview-image" />
                      </dd>
                    </>
                  )}
                </dl>
              </div>

              <div className="result-section">
                <h3>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
                    <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Twitter Card
                </h3>
                <dl>
                  <dt>Card Type</dt>
                  <dd>{result.twitter?.card || <span className="no-data">Not found</span>}</dd>
                  <dt>Title</dt>
                  <dd>{result.twitter?.title || <span className="no-data">Not found</span>}</dd>
                  <dt>Description</dt>
                  <dd>{result.twitter?.description || <span className="no-data">Not found</span>}</dd>
                  {isValidImageUrl(result.twitter?.image) && (
                    <>
                      <dt>Image</dt>
                      <dd>
                        <img src={result.twitter.image} alt="twitter:image" className="preview-image" />
                      </dd>
                    </>
                  )}
                </dl>
              </div>

              {result.custom && Object.keys(result.custom).length > 0 && (
                <div className="result-section">
                  <h3>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
                      <path d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Custom Selectors
                  </h3>
                  <dl>
                    {Object.entries(result.custom).map(([key, value]) => (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>{value || <span className="no-data">Not found</span>}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {result.json_ld && result.json_ld.length > 0 && (
                <div className="result-section">
                  <h3>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
                      <path d="M4 6h16M4 12h16M4 18h7" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    JSON-LD Data
                  </h3>
                  <pre>{JSON.stringify(result.json_ld, null, 2)}</pre>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" width="64" height="64">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <p>Ready to extract</p>
              <span>Enter a URL and click "Extract Metadata" to see results</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
