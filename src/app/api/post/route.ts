import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { TwitterClient } from '@/lib/twitter-client';
import { BskyAgent, RichText } from '@atproto/api';
import { createRestAPIClient } from 'masto';

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Fetch user settings
  const userSettings = await prisma.userSettings.findUnique({
    where: { userId: session.user.id },
  });

  if (!userSettings) {
    return NextResponse.json({ error: 'Please configure your API credentials in Settings first' }, { status: 400 });
  }
  const formData = await request.formData();
  const content = formData.get('content') as string;
  const hashtags = formData.get('hashtags') as string;
  const links = formData.get('links') as string;
  const previewLink = formData.get('previewLink') as string;
  const platforms = JSON.parse(formData.get('platforms') as string);
  const images = formData.getAll('images') as File[];

  // Format hashtags properly
  const formattedHashtags = hashtags
    .split(',')
    .map(tag => tag.trim())
    .filter(tag => tag)
    .map(tag => tag.startsWith('#') ? tag : `#${tag}`)
    .join(' ');

  const fullContent = [content, formattedHashtags, links]
    .filter(part => part && part.trim())
    .join(' ')
    .trim();

  const results: any = {};

  // Twitter
  if (platforms.twitter) {
    try {
      if (!userSettings.twitterApiKey || !userSettings.twitterApiSecret || 
          !userSettings.twitterAccessToken || !userSettings.twitterAccessTokenSecret) {
        results.twitter = { success: false, error: 'Twitter credentials not configured' };
      } else {
        console.log('Initializing custom Twitter client...');
        const twitterClient = new TwitterClient({
          apiKey: userSettings.twitterApiKey,
          apiSecret: userSettings.twitterApiSecret,
          accessToken: userSettings.twitterAccessToken,
          accessTokenSecret: userSettings.twitterAccessTokenSecret,
        });

      let mediaIds: string[] = [];
      if (images.length > 0) {
        // Twitter supports up to 4 images
        const twitterImages = images.slice(0, 4);
        console.log(`Uploading ${twitterImages.length} images to Twitter...`);
        
        for (let i = 0; i < twitterImages.length; i++) {
          const image = twitterImages[i];
          try {
            const buffer = Buffer.from(await image.arrayBuffer());
            const sizeMB = (buffer.length / (1024 * 1024)).toFixed(2);
            console.log(`Uploading image ${i + 1}: ${image.name}, size: ${sizeMB}MB, type: ${image.type}`);
            
            const mediaId = await twitterClient.uploadMedia(buffer, image.type);
            
            console.log(`Image ${i + 1} uploaded successfully, media_id: ${mediaId}`);
            mediaIds.push(mediaId);
            
            // Add delay between uploads
            if (i < twitterImages.length - 1) {
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
          } catch (uploadError: any) {
            console.error(`Failed to upload image ${i + 1}:`, uploadError.message);
            // If one image fails, continue with others
            console.log(`Skipping image ${i + 1}, continuing with remaining images...`);
          }
        }
      }

      console.log('Posting tweet with content:', fullContent.substring(0, 50) + '...');
      console.log('Media IDs:', mediaIds);
      
      const tweet = await twitterClient.tweet(fullContent, mediaIds.length > 0 ? mediaIds : undefined);
      console.log('Tweet posted successfully:', tweet);
      results.twitter = { success: true, id: tweet.data.id };
      }
    } catch (error: any) {
      console.error('Twitter error:', error);
      results.twitter = { 
        success: false, 
        error: error.message || 'Unknown error',
        details: error.toString()
      };
    }
  }

  // Bluesky
  if (platforms.bluesky) {
    try {
      if (!userSettings.bskyIdentifier || !userSettings.bskyPassword) {
        results.bluesky = { success: false, error: 'Bluesky credentials not configured' };
      } else {
        const agent = new BskyAgent({ service: 'https://bsky.social' });
        await agent.login({
          identifier: userSettings.bskyIdentifier,
          password: userSettings.bskyPassword,
        });

      let imagesData: any[] = [];
      if (images.length > 0) {
        // Bluesky supports up to 4 images
        const blueskyImages = images.slice(0, 4);
        for (const image of blueskyImages) {
          const buffer = Buffer.from(await image.arrayBuffer());
          const blob = await agent.uploadBlob(buffer, { encoding: image.type });
          imagesData.push({
            image: blob.data.blob,
            alt: '',
          });
        }
      }

      // Use RichText to properly parse URLs and hashtags
      const rt = new RichText({ text: fullContent });
      await rt.detectFacets(agent);

      // Determine embed type
      let embedContent: any = undefined;
      if (imagesData.length > 0) {
        embedContent = {
          $type: 'app.bsky.embed.images',
          images: imagesData,
        };
      } else if (previewLink && previewLink.trim()) {
        // Add link card preview for Bluesky using previewLink (not appended to text)
        try {
          const linkUrl = previewLink.trim();
          const response = await fetch(`${request.nextUrl.origin}/api/preview?url=${encodeURIComponent(linkUrl)}`);
          const preview = await response.json();
          
          if (preview.title) {
            // Upload preview image to Bluesky if available
            let thumbBlob = undefined;
            if (preview.image) {
              try {
                const imgResponse = await fetch(preview.image);
                const imgBuffer = Buffer.from(await imgResponse.arrayBuffer());
                const imgBlob = await agent.uploadBlob(imgBuffer, { encoding: 'image/jpeg' });
                thumbBlob = imgBlob.data.blob;
              } catch (imgError) {
                console.log('Failed to upload preview image:', imgError);
              }
            }

            embedContent = {
              $type: 'app.bsky.embed.external',
              external: {
                uri: linkUrl,
                title: preview.title || '',
                description: preview.description || '',
                ...(thumbBlob && { thumb: thumbBlob }),
              },
            };
          }
        } catch (e) {
          console.log('Failed to fetch preview for Bluesky:', e);
        }
      }

        const post = await agent.post({
          text: rt.text,
          facets: rt.facets,
          embed: embedContent,
        });
        results.bluesky = { success: true, uri: post.uri };
      }
    } catch (error) {
      results.bluesky = { success: false, error: (error as Error).message };
    }
  }

  // Mastodon
  if (platforms.mastodon) {
    try {
      if (!userSettings.mastodonAccessToken || !userSettings.mastodonInstance) {
        results.mastodon = { success: false, error: 'Mastodon credentials not configured' };
      } else {
        const masto = createRestAPIClient({
          url: userSettings.mastodonInstance,
          accessToken: userSettings.mastodonAccessToken,
        });

      let mediaIds: string[] = [];
      if (images.length > 0) {
        // Mastodon supports up to 4 images
        const mastodonImages = images.slice(0, 4);
        for (const image of mastodonImages) {
          const buffer = Buffer.from(await image.arrayBuffer());
          const attachment = await masto.v2.media.create({
            file: new Blob([buffer], { type: image.type }),
          });
          mediaIds.push(attachment.id);
        }
      }

        const status = await masto.v1.statuses.create({
          status: fullContent,
          mediaIds: mediaIds.length > 0 ? mediaIds : undefined,
        });
        results.mastodon = { success: true, id: status.id };
      }
    } catch (error) {
      results.mastodon = { success: false, error: (error as Error).message };
    }
  }

  return NextResponse.json(results);
}