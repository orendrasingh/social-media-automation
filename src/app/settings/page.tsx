'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

export default function Settings() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [settings, setSettings] = useState({
    twitterApiKey: '',
    twitterApiSecret: '',
    twitterAccessToken: '',
    twitterAccessTokenSecret: '',
    twitterBearerToken: '',
    bskyIdentifier: '',
    bskyPassword: '',
    mastodonAccessToken: '',
    mastodonClientKey: '',
    mastodonClientSecret: '',
    mastodonInstance: 'https://mastodon.social',
  });

  useEffect(() => {
    if (status === 'authenticated') {
      fetchSettings();
    }
  }, [status]);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        if (data) {
          setSettings({
            twitterApiKey: data.twitterApiKey || '',
            twitterApiSecret: data.twitterApiSecret || '',
            twitterAccessToken: data.twitterAccessToken || '',
            twitterAccessTokenSecret: data.twitterAccessTokenSecret || '',
            twitterBearerToken: data.twitterBearerToken || '',
            bskyIdentifier: data.bskyIdentifier || '',
            bskyPassword: data.bskyPassword || '',
            mastodonAccessToken: data.mastodonAccessToken || '',
            mastodonClientKey: data.mastodonClientKey || '',
            mastodonClientSecret: data.mastodonClientSecret || '',
            mastodonInstance: data.mastodonInstance || 'https://mastodon.social',
          });
        }
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setSuccess('Settings saved successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to save settings');
      }
    } catch (error) {
      setError('An error occurred while saving settings');
    } finally {
      setLoading(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">API Settings</h1>
            <p className="text-gray-600 mt-2">Configure your social media platform credentials</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}
            {success && (
              <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-lg">
                {success}
              </div>
            )}

            {/* Twitter Section */}
            <div className="border-b pb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Twitter / X</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">API Key</label>
                  <input
                    type="text"
                    value={settings.twitterApiKey}
                    onChange={(e) => setSettings({ ...settings, twitterApiKey: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 placeholder-gray-400"
                    placeholder="Your Twitter API Key"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">API Secret</label>
                  <input
                    type="password"
                    value={settings.twitterApiSecret}
                    onChange={(e) => setSettings({ ...settings, twitterApiSecret: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 placeholder-gray-400"
                    placeholder="Your Twitter API Secret"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Access Token</label>
                  <input
                    type="text"
                    value={settings.twitterAccessToken}
                    onChange={(e) => setSettings({ ...settings, twitterAccessToken: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 placeholder-gray-400"
                    placeholder="Your Twitter Access Token"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Access Token Secret</label>
                  <input
                    type="password"
                    value={settings.twitterAccessTokenSecret}
                    onChange={(e) => setSettings({ ...settings, twitterAccessTokenSecret: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 placeholder-gray-400"
                    placeholder="Your Twitter Access Token Secret"
                  />
                </div>
              </div>
            </div>

            {/* Bluesky Section */}
            <div className="border-b pb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Bluesky</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Handle</label>
                  <input
                    type="text"
                    value={settings.bskyIdentifier}
                    onChange={(e) => setSettings({ ...settings, bskyIdentifier: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 placeholder-gray-400"
                    placeholder="username.bsky.social"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">App Password</label>
                  <input
                    type="password"
                    value={settings.bskyPassword}
                    onChange={(e) => setSettings({ ...settings, bskyPassword: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 placeholder-gray-400"
                    placeholder="xxxx-xxxx-xxxx-xxxx"
                  />
                </div>
              </div>
            </div>

            {/* Mastodon Section */}
            <div className="pb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Mastodon</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Instance URL</label>
                  <input
                    type="url"
                    value={settings.mastodonInstance}
                    onChange={(e) => setSettings({ ...settings, mastodonInstance: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 placeholder-gray-400"
                    placeholder="https://mastodon.social"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Access Token</label>
                  <input
                    type="password"
                    value={settings.mastodonAccessToken}
                    onChange={(e) => setSettings({ ...settings, mastodonAccessToken: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-gray-900 placeholder-gray-400"
                    placeholder="Your Mastodon Access Token"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                {loading ? 'Saving...' : 'Save Settings'}
              </button>
              <button
                type="button"
                onClick={() => router.push('/')}
                className="px-6 py-3 border-2 border-gray-300 rounded-lg font-semibold text-gray-900 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
