import { useState, useEffect } from 'react';
import { apiKeysApi, metadataApi } from '../api/client';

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
      <h1>API Playground</h1>
      <p>Test the metadata extraction API with your API key.</p>

      <div className="playground-grid">
        <div className="playground-form">
          <h2>Request</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="apiKeyInput">API Key</label>
              <input
                type="password"
                id="apiKeyInput"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Paste your full API key here"
                required
              />
              <small>Your API keys: {apiKeys.map(k => k.key_prefix + '...').join(', ') || 'None'}</small>
            </div>

            <div className="form-group">
              <label htmlFor="url">URL to Extract</label>
              <input
                type="url"
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                required
              />
            </div>

            <div className="form-group checkbox">
              <label>
                <input
                  type="checkbox"
                  checked={includeJsonLd}
                  onChange={(e) => setIncludeJsonLd(e.target.checked)}
                />
                Include JSON-LD data
              </label>
            </div>

            <div className="form-group checkbox">
              <label>
                <input
                  type="checkbox"
                  checked={skipCache}
                  onChange={(e) => setSkipCache(e.target.checked)}
                />
                Skip cache (fetch fresh data)
              </label>
            </div>

            <div className="form-group">
              <label htmlFor="customSelectors">Custom CSS Selectors (JSON)</label>
              <textarea
                id="customSelectors"
                value={customSelectors}
                onChange={(e) => setCustomSelectors(e.target.value)}
                placeholder='{"price": ".product-price", "rating": "[data-rating]"}'
                rows={3}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Extracting...' : 'Extract Metadata'}
            </button>
          </form>

          {error && <div className="error-message">{error}</div>}
        </div>

        <div className="playground-result">
          <h2>Response</h2>
          {result ? (
            <div className="result-content">
              {result.error && (
                <div className="error-message">Error: {result.error}</div>
              )}

              <div className="result-section">
                <h3>Standard Metadata</h3>
                <dl>
                  <dt>Title</dt>
                  <dd>{result.standard?.title || '-'}</dd>
                  <dt>Description</dt>
                  <dd>{result.standard?.description || '-'}</dd>
                  <dt>Author</dt>
                  <dd>{result.standard?.author || '-'}</dd>
                  <dt>Keywords</dt>
                  <dd>{result.standard?.keywords || '-'}</dd>
                  <dt>Favicon</dt>
                  <dd>
                    {isValidImageUrl(result.standard?.favicon) && (
                      <img src={result.standard.favicon} alt="favicon" className="favicon" />
                    )}
                    {result.standard?.favicon || '-'}
                  </dd>
                </dl>
              </div>

              <div className="result-section">
                <h3>OpenGraph</h3>
                <dl>
                  <dt>Title</dt>
                  <dd>{result.opengraph?.title || '-'}</dd>
                  <dt>Description</dt>
                  <dd>{result.opengraph?.description || '-'}</dd>
                  <dt>Image</dt>
                  <dd>
                    {isValidImageUrl(result.opengraph?.image) && (
                      <img src={result.opengraph.image} alt="og:image" className="preview-image" />
                    )}
                  </dd>
                  <dt>Site Name</dt>
                  <dd>{result.opengraph?.site_name || '-'}</dd>
                  <dt>Type</dt>
                  <dd>{result.opengraph?.type || '-'}</dd>
                </dl>
              </div>

              <div className="result-section">
                <h3>Twitter Card</h3>
                <dl>
                  <dt>Card Type</dt>
                  <dd>{result.twitter?.card || '-'}</dd>
                  <dt>Title</dt>
                  <dd>{result.twitter?.title || '-'}</dd>
                  <dt>Description</dt>
                  <dd>{result.twitter?.description || '-'}</dd>
                  <dt>Image</dt>
                  <dd>
                    {isValidImageUrl(result.twitter?.image) && (
                      <img src={result.twitter.image} alt="twitter:image" className="preview-image" />
                    )}
                  </dd>
                </dl>
              </div>

              {result.custom && Object.keys(result.custom).length > 0 && (
                <div className="result-section">
                  <h3>Custom Selectors</h3>
                  <dl>
                    {Object.entries(result.custom).map(([key, value]) => (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>{value || '-'}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {result.json_ld && result.json_ld.length > 0 && (
                <div className="result-section">
                  <h3>JSON-LD Data</h3>
                  <pre>{JSON.stringify(result.json_ld, null, 2)}</pre>
                </div>
              )}

              <div className="result-meta">
                <span className={result.cached ? 'cached' : 'fresh'}>
                  {result.cached ? 'From Cache' : 'Fresh Fetch'}
                </span>
              </div>
            </div>
          ) : (
            <p className="empty-state">Submit a URL to see the extracted metadata.</p>
          )}
        </div>
      </div>
    </div>
  );
}
