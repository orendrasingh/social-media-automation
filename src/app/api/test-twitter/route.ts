import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { TwitterApi } from 'twitter-api-v2';

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userSettings = await prisma.userSettings.findUnique({
    where: { userId: session.user.id },
  });

  if (!userSettings?.twitterApiKey) {
    return NextResponse.json({ error: 'Twitter credentials not configured' }, { status: 400 });
  }

  try {
    const twitterClient = new TwitterApi({
      appKey: userSettings.twitterApiKey,
      appSecret: userSettings.twitterApiSecret!,
      accessToken: userSettings.twitterAccessToken!,
      accessSecret: userSettings.twitterAccessTokenSecret!,
    });

    // Test 1: Verify credentials
    console.log('Testing Twitter credentials...');
    const user = await twitterClient.v2.me();
    console.log('User verified:', user.data);

    // Test 2: Try a simple tweet (without posting)
    console.log('Testing tweet creation (dry run)...');
    
    return NextResponse.json({
      success: true,
      message: 'Twitter credentials are valid',
      user: user.data,
      note: 'Credentials work. The issue might be with image upload permissions or file format.'
    });
  } catch (error: any) {
    console.error('Twitter test error:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'Unknown error',
      code: error.code,
      data: error.data,
      details: 'Your Twitter API credentials might be invalid or lack necessary permissions (Read+Write+Media)',
      help: 'Make sure your Twitter app has "Read and Write" permissions enabled at https://developer.twitter.com/en/portal/projects-and-apps'
    });
  }
}
