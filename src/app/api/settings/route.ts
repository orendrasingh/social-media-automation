import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const settings = await prisma.userSettings.findUnique({
      where: { userId: session.user.id },
    });

    return NextResponse.json(settings);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await request.json();

    const settings = await prisma.userSettings.upsert({
      where: { userId: session.user.id },
      update: {
        twitterApiKey: data.twitterApiKey || null,
        twitterApiSecret: data.twitterApiSecret || null,
        twitterAccessToken: data.twitterAccessToken || null,
        twitterAccessTokenSecret: data.twitterAccessTokenSecret || null,
        twitterBearerToken: data.twitterBearerToken || null,
        bskyIdentifier: data.bskyIdentifier || null,
        bskyPassword: data.bskyPassword || null,
        mastodonAccessToken: data.mastodonAccessToken || null,
        mastodonClientKey: data.mastodonClientKey || null,
        mastodonClientSecret: data.mastodonClientSecret || null,
        mastodonInstance: data.mastodonInstance || null,
      },
      create: {
        userId: session.user.id,
        twitterApiKey: data.twitterApiKey || null,
        twitterApiSecret: data.twitterApiSecret || null,
        twitterAccessToken: data.twitterAccessToken || null,
        twitterAccessTokenSecret: data.twitterAccessTokenSecret || null,
        twitterBearerToken: data.twitterBearerToken || null,
        bskyIdentifier: data.bskyIdentifier || null,
        bskyPassword: data.bskyPassword || null,
        mastodonAccessToken: data.mastodonAccessToken || null,
        mastodonClientKey: data.mastodonClientKey || null,
        mastodonClientSecret: data.mastodonClientSecret || null,
        mastodonInstance: data.mastodonInstance || null,
      },
    });

    return NextResponse.json(settings);
  } catch (error) {
    console.error('Settings save error:', error);
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 });
  }
}
