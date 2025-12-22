import { useState, useEffect } from 'react';
import { apiKeysApi } from '../api/client';

export default function Dashboard() {
  const [apiKeys, setApiKeys] = useState([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKey, setNewKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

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
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard">
      <h1>API Keys</h1>

      {error && <div className="error-message">{error}</div>}

      {newKey && (
        <div className="new-key-alert">
          <h3>New API Key Created</h3>
          <p>Make sure to copy your API key now. You won't be able to see it again!</p>
          <div className="key-display">
            <code>{newKey.key}</code>
            <button onClick={() => copyToClipboard(newKey.key)} className="btn btn-small">
              Copy
            </button>
          </div>
          <button onClick={() => setNewKey(null)} className="btn btn-outline">
            Dismiss
          </button>
        </div>
      )}

      <div className="create-key-form">
        <h2>Create New API Key</h2>
        <form onSubmit={handleCreateKey}>
          <div className="form-row">
            <input
              type="text"
              placeholder="Key name (e.g., Production, Development)"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create Key'}
            </button>
          </div>
        </form>
      </div>

      <div className="api-keys-list">
        <h2>Your API Keys</h2>
        {apiKeys.length === 0 ? (
          <p className="empty-state">No API keys yet. Create one to get started.</p>
        ) : (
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
                  <td>{key.name}</td>
                  <td><code>{key.key_prefix}...</code></td>
                  <td>{new Date(key.created_at).toLocaleDateString()}</td>
                  <td>
                    {key.last_used_at
                      ? new Date(key.last_used_at).toLocaleDateString()
                      : 'Never'}
                  </td>
                  <td>
                    <button
                      onClick={() => handleDeleteKey(key.id)}
                      className="btn btn-danger btn-small"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
