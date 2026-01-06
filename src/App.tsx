import { useState } from 'react';
import { Youtube, Download, Loader2, LogIn } from 'lucide-react';

interface ChannelResult {
  handle: string;
  channelId: string | null;
  error?: string;
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [handles, setHandles] = useState('');
  const [results, setResults] = useState<ChannelResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (username === 'Roberto' && password === 'Maradona666') {
      setIsAuthenticated(true);
    } else {
      setLoginError('Invalid username or password');
    }
  };

  const fetchChannelIds = async () => {
    if (!handles.trim()) {
      setError('Please enter at least one channel handle');
      return;
    }

    setLoading(true);
    setError('');
    setResults([]);

    const handleList = handles
      .split('\n')
      .map(h => {
        let trimmed = h.trim();
        if (trimmed.startsWith('https://www.youtube.com/@')) {
          trimmed = '@' + trimmed.replace('https://www.youtube.com/@', '');
        } else if (trimmed.startsWith('http://www.youtube.com/@')) {
          trimmed = '@' + trimmed.replace('http://www.youtube.com/@', '');
        } else if (trimmed.startsWith('www.youtube.com/@')) {
          trimmed = '@' + trimmed.replace('www.youtube.com/@', '');
        } else if (trimmed.startsWith('youtube.com/@')) {
          trimmed = '@' + trimmed.replace('youtube.com/@', '');
        }
        return trimmed;
      })
      .filter(h => h.length > 0);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/youtube-channel-lookup`;
      const headers = {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ handles: handleList }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch channel IDs');
      }

      setResults(data.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    const csvRows = ['Handle,Channel ID,Status'];

    results.forEach(r => {
      const status = r.error ? r.error : 'Success';
      const channelId = r.channelId || 'N/A';
      csvRows.push(`"${r.handle}","${channelId}","${status}"`);
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = Date.now();
    a.download = `youtube-channels-${timestamp}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const downloadChannelIdsList = () => {
    const channelIds = results
      .filter(r => r.channelId)
      .map(r => r.channelId)
      .join('\n');

    const blob = new Blob([channelIds], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = Date.now();
    a.download = `channel-ids-${timestamp}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <div className="text-center mb-8">
              <div className="flex items-center justify-center mb-4">
                <Youtube className="w-12 h-12 text-red-600" />
              </div>
              <h1 className="text-3xl font-bold text-slate-800 mb-2">
                YouTube Channel ID Converter
              </h1>
              <p className="text-slate-600">
                Please login to continue
              </p>
            </div>

            <form onSubmit={handleLogin}>
              <div className="mb-4">
                <label htmlFor="username" className="block text-sm font-semibold text-slate-700 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="mb-6">
                <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>

              {loginError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                <LogIn className="w-5 h-5" />
                Login
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex items-center justify-center mb-4">
              <Youtube className="w-12 h-12 text-red-600" />
            </div>
            <h1 className="text-4xl font-bold text-slate-800 mb-3">
              YouTube Channel ID Converter
            </h1>
            <p className="text-slate-600 text-lg">
              Convert YouTube channel handles to channel IDs instantly
            </p>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
            <div className="mb-6">
              <label htmlFor="handles" className="block text-sm font-semibold text-slate-700 mb-3">
                Enter YouTube Channel Handles or URLs
                <span className="text-slate-500 font-normal ml-2">(one per line)</span>
              </label>
              <textarea
                id="handles"
                value={handles}
                onChange={(e) => setHandles(e.target.value)}
                placeholder="@channelname1&#10;https://www.youtube.com/@channelname2&#10;@channelname3"
                className="w-full h-48 px-4 py-3 border-2 border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none font-mono text-sm"
                disabled={loading}
              />
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                {error}
              </div>
            )}

            <button
              onClick={fetchChannelIds}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white font-semibold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-md"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Fetching Channel IDs...
                </>
              ) : (
                <>
                  <Youtube className="w-5 h-5" />
                  Get Channel IDs
                </>
              )}
            </button>
          </div>

          {/* Results */}
          {results.length > 0 && (
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-slate-800">Results</h2>
                <div className="flex gap-3">
                  <button
                    onClick={downloadChannelIdsList}
                    className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Channel IDs TXT
                  </button>
                  <button
                    onClick={downloadCSV}
                    className="bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Download CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-slate-200">
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">Handle</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">Channel ID</th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((result, index) => (
                      <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono text-sm">{result.handle}</td>
                        <td className="py-3 px-4 font-mono text-sm">
                          {result.channelId ? (
                            <span className="text-green-700">{result.channelId}</span>
                          ) : (
                            <span className="text-slate-400">N/A</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {result.error ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                              {result.error}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                              Success
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
