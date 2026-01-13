'use client';

import { useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

// Compress image to meet platform requirements (max 1MB for Bluesky, 5MB for Twitter)
const compressImage = async (file: File, maxSizeMB: number = 1): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // If image is too large, scale it down
        const maxDimension = 2048;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = (height / width) * maxDimension;
            width = maxDimension;
          } else {
            width = (width / height) * maxDimension;
            height = maxDimension;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, width, height);
        
        // Determine output format - preserve PNG if original is PNG and small enough
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const extension = outputType === 'image/png' ? '.png' : '.jpg';
        const originalName = file.name.replace(/\.[^/.]+$/, '');
        
        // Try different quality levels to get under the size limit
        let quality = 0.92;
        const tryCompress = () => {
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const sizeMB = blob.size / (1024 * 1024);
                if (sizeMB > maxSizeMB && quality > 0.5) {
                  quality -= 0.1;
                  tryCompress();
                } else if (sizeMB > maxSizeMB && outputType === 'image/png') {
                  // If PNG is still too large, convert to JPEG
                  canvas.toBlob(
                    (jpegBlob) => {
                      if (jpegBlob) {
                        const compressedFile = new File([jpegBlob], originalName + '.jpg', {
                          type: 'image/jpeg',
                          lastModified: Date.now(),
                        });
                        resolve(compressedFile);
                      } else {
                        reject(new Error('Failed to compress image'));
                      }
                    },
                    'image/jpeg',
                    0.85
                  );
                } else {
                  const compressedFile = new File([blob], originalName + extension, {
                    type: outputType,
                    lastModified: Date.now(),
                  });
                  resolve(compressedFile);
                }
              } else {
                reject(new Error('Failed to create blob'));
              }
            },
            outputType,
            quality
          );
        };
        tryCompress();
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

export default function Home() {
  const { data: session } = useSession();
  const router = useRouter();
  const [content, setContent] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [links, setLinks] = useState('');
  const [previewLink, setPreviewLink] = useState('');
  const [images, setImages] = useState<FileList | null>(null);
  const [platforms, setPlatforms] = useState({
    twitter: false,
    bluesky: false,
    mastodon: false,
  });
  const [linkPreview, setLinkPreview] = useState<any>(null);
  const [postingResult, setPostingResult] = useState<any>(null);
  const [isPosting, setIsPosting] = useState(false);

  const handlePreviewLinkChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = e.target.value;
    setPreviewLink(url);
    if (url) {
      try {
        const response = await fetch(`/api/preview?url=${encodeURIComponent(url)}`);
        const data = await response.json();
        setLinkPreview(data);
      } catch (error) {
        console.error('Error fetching preview:', error);
      }
    } else {
      setLinkPreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPosting(true);
    setPostingResult(null);
    
    const formData = new FormData();
    formData.append('content', content);
    formData.append('hashtags', hashtags);
    formData.append('links', links);
    formData.append('previewLink', previewLink);
    formData.append('platforms', JSON.stringify(platforms));
    
    // Compress images if they're too large for any platform
    // Bluesky: 1MB, Twitter: 5MB, Mastodon: 8MB
    if (images) {
      for (let i = 0; i < images.length; i++) {
        const originalFile = images[i];
        const originalSizeMB = originalFile.size / (1024 * 1024);
        
        // Only compress if exceeds platform limits
        const maxSize = platforms.bluesky ? 0.95 : 4.5;
        
        if (originalSizeMB > maxSize) {
          console.log(`Compressing ${originalFile.name} (${originalSizeMB.toFixed(2)}MB)...`);
          try {
            const compressedFile = await compressImage(originalFile, maxSize);
            const compressedSizeMB = compressedFile.size / (1024 * 1024);
            console.log(`Compressed to ${compressedSizeMB.toFixed(2)}MB`);
            formData.append('images', compressedFile);
          } catch (error) {
            console.error(`Failed to compress image ${i + 1}:`, error);
            formData.append('images', originalFile);
          }
        } else {
          formData.append('images', originalFile);
        }
      }
    }

    try {
      const response = await fetch('/api/post', {
        method: 'POST',
        body: formData,
      });
      const result = await response.json();
      setPostingResult(result);
      if (response.ok && !result.error) {
        // Clear form on success
        setContent('');
        setHashtags('');
        setLinks('');
        setPreviewLink('');
        setImages(null);
        setLinkPreview(null);
      }
    } catch (error) {
      setPostingResult({ error: 'Network error: ' + error });
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Social Media Poster
          </h1>
          <div className="flex items-center gap-4">
            <Link
              href="/settings"
              className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium transition-colors"
            >
              Settings
            </Link>
            <button
              onClick={() => signOut()}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Create New Post</h2>
            <p className="text-gray-600 mt-1">Share your content across multiple platforms</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Content</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-gray-900 placeholder-gray-400"
              rows={4}
              placeholder="What's on your mind?"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Hashtags (comma separated)</label>
            <input
              type="text"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-gray-900 placeholder-gray-400"
              placeholder="#hashtag1, #hashtag2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Preview Link (for card embed)</label>
            <input
              type="url"
              value={previewLink}
              onChange={handlePreviewLinkChange}
              className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-gray-900 placeholder-gray-400"
              placeholder="https://example.com (won't be added to post text)"
            />
            <p className="text-xs text-gray-500 mt-1">This link will show as a preview card but won't be appended to your post text</p>
            {linkPreview && (
              <div className="mt-2 p-3 border-2 border-gray-200 rounded-lg bg-gray-50">
                <h3 className="font-semibold text-gray-900">{linkPreview.title}</h3>
                <p className="text-gray-700 text-sm mt-1">{linkPreview.description}</p>
                {linkPreview.image && <img src={linkPreview.image} alt="Preview" className="mt-2 max-w-full h-auto rounded" />}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Images {images && images.length > 0 && `(${images.length} selected)`}
            </label>
            <input
              type="file"
              multiple
              onChange={(e) => setImages(e.target.files)}
              className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-gray-900 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              accept="image/*"
            />
            <p className="text-xs text-gray-500 mt-1">
              Twitter/Bluesky/Mastodon: Up to 4 images per post
            </p>
            {images && images.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                {Array.from(images).map((file, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg border-2 border-gray-200"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all rounded-lg flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          const dt = new DataTransfer();
                          Array.from(images)
                            .filter((_, i) => i !== index)
                            .forEach(f => dt.items.add(f));
                          setImages(dt.files.length > 0 ? dt.files : null);
                        }}
                        className="opacity-0 group-hover:opacity-100 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-medium hover:bg-red-600 transition-all"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-xs text-gray-600 mt-1 truncate">{file.name}</p>
                  </div>
                ))}
              </div>
            )}
            {images && images.length > 4 && (
              <p className="text-xs text-orange-600 mt-2 font-medium">
                ⚠️ Note: Only the first 4 images will be posted to each platform
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Platforms</label>
            <div className="space-y-3">
              <label className="flex items-center cursor-pointer text-gray-900">
                <input
                  type="checkbox"
                  checked={platforms.twitter}
                  onChange={(e) => setPlatforms({ ...platforms, twitter: e.target.checked })}
                  className="mr-3 w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="font-medium">Twitter</span>
              </label>
              <label className="flex items-center cursor-pointer text-gray-900">
                <input
                  type="checkbox"
                  checked={platforms.bluesky}
                  onChange={(e) => setPlatforms({ ...platforms, bluesky: e.target.checked })}
                  className="mr-3 w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="font-medium">Bluesky</span>
              </label>
              <label className="flex items-center cursor-pointer text-gray-900">
                <input
                  type="checkbox"
                  checked={platforms.mastodon}
                  onChange={(e) => setPlatforms({ ...platforms, mastodon: e.target.checked })}
                  className="mr-3 w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="font-medium">Mastodon</span>
              </label>
            </div>
          </div>
          <button
            type="submit"
            disabled={isPosting}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            {isPosting ? 'Posting...' : 'Post to Selected Platforms'}
          </button>
        </form>
        {postingResult && (
          <div className="mt-6 p-4 bg-gray-100 rounded-md">
            <h3 className="text-lg font-semibold mb-2">Posting Results:</h3>
            {Object.entries(postingResult).map(([platform, result]: [string, any]) => (
              <div key={platform} className="mb-3 p-2 border rounded">
                <strong className="block">{platform.charAt(0).toUpperCase() + platform.slice(1)}:</strong>{' '}
                {result.success ? (
                  <span className="text-green-600">✓ Success - {result.id || result.uri || 'Posted'}</span>
                ) : (
                  <div className="text-red-600">
                    <div>✗ Failed - {result.error}</div>
                    {result.details && (
                      <pre className="mt-1 text-xs bg-red-50 p-2 rounded overflow-auto">
                        {JSON.stringify(result.details, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        </div>
      </main>
    </div>
  );
}

