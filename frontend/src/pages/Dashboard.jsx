import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiKeysApi } from '../api/client';

export default function Dashboard() {
  const [apiKeys, setApiKeys] = useState([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKey, setNewKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const loadApiKeys = async () => {
    try {
      const res = await apiKeysApi.list();
      setApiKeys(res.data);
    } catch (err) {
      setError('Failed to load API keys');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApiKeys();
  }, []);

  const handleCreateKey = async (e) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;

    setCreating(true);
    setError('');

    try {
      const res = await apiKeysApi.create(newKeyName);
      setNewKey(res.data);
      setNewKeyName('');
      loadApiKeys();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create API key');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteKey = async (id) => {
    if (!confirm('Are you sure you want to delete this API key?')) return;

    try {
      await apiKeysApi.delete(id);
      loadApiKeys();
    } catch (err) {
      setError('Failed to delete API key');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return <div className="loading">Loading your API keys...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>API Keys</h1>
          <p className="dashboard-subtitle">Manage your API keys for the Link Previewer service</p>
        </div>
        <Link to="/playground" className="btn btn-outline">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <path d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/>
            <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          Try Playground
        </Link>
      </div>

      {error && <div className="error-message">{error}</div>}

      {newKey && (
        <div className="new-key-alert">
          <div className="new-key-header">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h3>API Key Created Successfully</h3>
          </div>
          <p>Copy your API key now. For security reasons, it won't be shown again.</p>
          <div className="key-display">
            <code>{newKey.key}</code>
            <button onClick={() => copyToClipboard(newKey.key)} className="btn btn-small">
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
                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                  </svg>
                  Copy
                </>
              )}
            </button>
          </div>
          <button onClick={() => setNewKey(null)} className="btn btn-outline btn-small">
            Dismiss
          </button>
        </div>
      )}

      <div className="api-keys-list">
        <div className="card-header">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="24" height="24">
            <path d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <h2>Your API Keys</h2>
          <span className="key-count">{apiKeys.length} key{apiKeys.length !== 1 ? 's' : ''}</span>
        </div>

        <form onSubmit={handleCreateKey} className="create-key-inline">
          <div className="create-key-input">
            <input
              type="text"
              placeholder="Enter a name for your new API key..."
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={creating}>
            {creating ? (
              <>
                <span className="btn-spinner"></span>
                Creating...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Create Key
              </>
            )}
          </button>
        </form>

        {apiKeys.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" width="48" height="48">
              <path d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <p>No API keys yet</p>
            <span>Create your first key above to get started</span>
          </div>
        ) : (
          <div className="keys-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Key Prefix</th>
                  <th>Created</th>
                  <th>Last Used</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {apiKeys.map((key) => (
                  <tr key={key.id}>
                    <td>
                      <span className="key-name">{key.name}</span>
                    </td>
                    <td><code>{key.key_prefix}...</code></td>
                    <td>{new Date(key.created_at).toLocaleDateString()}</td>
                    <td>
                      {key.last_used_at ? (
                        <span className="last-used">{new Date(key.last_used_at).toLocaleDateString()}</span>
                      ) : (
                        <span className="never-used">Never used</span>
                      )}
                    </td>
                    <td>
                      <button
                        onClick={() => handleDeleteKey(key.id)}
                        className="btn btn-danger btn-small"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                          <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
