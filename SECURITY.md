# Security Policy

## Handling Credentials

This application requires API credentials for Twitter, Bluesky, and Mastodon. **NEVER commit these credentials to version control.**

### Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Generate a secure `NEXTAUTH_SECRET`:
   ```bash
   openssl rand -base64 32
   ```

3. Update `.env` with your secret and database configuration.

### API Credentials

API credentials are **NOT** stored in environment variables. They are stored encrypted in the database per user:

1. Start the application
2. Sign up for an account
3. Navigate to Settings page
4. Enter your API credentials:
   - **Twitter**: API Key, API Secret, Access Token, Access Secret
   - **Bluesky**: Handle (username), App Password
   - **Mastodon**: Instance URL, Access Token

### Obtaining API Credentials

#### Twitter
1. Go to [Twitter Developer Portal](https://developer.twitter.com/)
2. Create a new app with OAuth 1.0a
3. Get API Key, API Secret, Access Token, Access Secret
4. Ensure app has **Read and Write** permissions

#### Bluesky
1. Login to your Bluesky account
2. Go to Settings → App Passwords
3. Generate a new app password
4. Use your handle (e.g., `yourname.bsky.social`) and the app password

#### Mastodon
1. Login to your Mastodon instance
2. Go to Settings → Development → New Application
3. Grant necessary permissions (write:statuses, write:media)
4. Copy the access token

## Security Best Practices

1. **Never commit `.env` files** - They are gitignored by default
2. **Never commit database files** - They contain user credentials
3. **Never share your NEXTAUTH_SECRET** - Generate a unique one for each deployment
4. **Use HTTPS in production** - Set `NEXTAUTH_URL` to your HTTPS domain
5. **Rotate credentials regularly** - Update API keys periodically
6. **Use different credentials** - Don't reuse the same API keys across environments

