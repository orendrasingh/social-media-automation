# Social Media Multi-Poster

A Next.js application for posting content simultaneously to Twitter, Bluesky, and Mastodon with support for multiple images, hashtags, and link previews.

## Features

- 🚀 Post to multiple platforms at once (Twitter, Bluesky, Mastodon)
- 🖼️ Multiple image support (up to 4 images per post)
- 📏 Automatic image compression (platform-specific limits: Bluesky 1MB, Twitter 5MB)
- 🔗 Link preview generation with Open Graph metadata
- #️⃣ Automatic hashtag formatting
- 👤 User authentication with NextAuth.js
- ⚙️ Per-user credential management
- 🐳 Docker support for easy deployment
- 🎨 Clean, responsive UI with Tailwind CSS

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Authentication**: NextAuth.js with JWT
- **Database**: SQLite with Prisma ORM
- **APIs**: Custom Twitter OAuth client, @atproto/api (Bluesky), masto (Mastodon)
- **Deployment**: Docker with multi-stage builds

## Prerequisites

- Node.js 20 or higher
- npm or yarn
- API credentials for platforms you want to use (see [SECURITY.md](SECURITY.md))

## Quick Start

### Local Development

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd comms_automate
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Run the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

7. **Sign up and configure**
   - Create an account
   - Go to Settings
   - Enter your API credentials for each platform

### Docker Deployment

See [DOCKER.md](DOCKER.md) for complete Docker deployment instructions.

Quick start:
```bash
docker-compose up --build
```

## API Credentials Setup

You'll need API credentials for each platform you want to use. See [SECURITY.md](SECURITY.md#obtaining-api-credentials) for detailed instructions.

### Quick Links
- [Twitter Developer Portal](https://developer.twitter.com/)
- [Bluesky App Passwords](https://bsky.app/settings/app-passwords)
- Your Mastodon instance → Settings → Development

## Project Structure

```
comms_automate/
├── src/
│   ├── app/
│   │   ├── api/          # API routes
│   │   ├── auth/         # Authentication pages
│   │   ├── settings/     # Settings page
│   │   └── page.tsx      # Main posting interface
│   ├── lib/
│   │   ├── auth.ts       # NextAuth configuration
│   │   ├── prisma.ts     # Database client
│   │   └── twitter-client.ts  # Custom Twitter OAuth
│   └── types/            # TypeScript types
├── prisma/
│   └── schema.prisma     # Database schema
├── public/               # Static assets
├── .env.example          # Environment template
├── DOCKER.md            # Docker documentation
├── SECURITY.md          # Security guidelines
└── README.md            # This file
```

## Usage

1. **Sign in** to your account
2. **Go to Settings** and add your API credentials for each platform
3. **Return to home page**
4. **Compose your post**:
   - Enter your content
   - Add hashtags (comma-separated, # added automatically)
   - Upload images (up to 4, automatically compressed)
   - Add a preview link (optional, shows preview card but doesn't append to post)
5. **Click "Post to All Platforms"**

## Platform-Specific Features

### Twitter
- Custom OAuth 1.0a implementation for reliability
- Up to 4 images per tweet
- Max 5MB per image (automatic compression applied)
- 1-second delay between media uploads for API stability

### Bluesky
- RichText facets for interactive hashtags and links
- Link preview cards with thumbnail images
- Up to 4 images per post
- Max 1MB per image (automatic compression applied)

### Mastodon
- Up to 4 media attachments
- Alt text support (future feature)
- Instance-specific limits respected

## Development

### Database Management

```bash
# Generate Prisma client
npx prisma generate

# Push schema changes
npx prisma db push

# Open Prisma Studio
npx prisma studio
```

### Building for Production

```bash
npm run build
npm start
```

## Security

- **Never commit `.env` files** or database files
- API credentials are stored per-user in the database
- Passwords are hashed with bcrypt
- See [SECURITY.md](SECURITY.md) for detailed security guidelines

## Troubleshooting

### Database Issues
- If you see Prisma errors, run `npx prisma generate && npx prisma db push`
- Database file location: `./prisma/dev.db` (local) or `/app/prisma/dev.db` (Docker)

### Image Upload Fails
- Check image size (will auto-compress to platform limits)
- Ensure you're not exceeding 4 images
- Verify API credentials in Settings

### Platform-Specific Errors
- **Twitter**: Ensure app has Read and Write permissions
- **Bluesky**: Use app password, not main account password
- **Mastodon**: Verify instance URL format (https://mastodon.social)

## Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Authentication by [NextAuth.js](https://next-auth.js.org/)
- Database ORM by [Prisma](https://www.prisma.io/)
- Twitter integration via custom OAuth implementation
- Bluesky integration via [@atproto/api](https://github.com/bluesky-social/atproto)
- Mastodon integration via [masto](https://github.com/neet/masto.js)

## License

MIT

## Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you would like to change.
