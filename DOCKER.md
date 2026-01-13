# Docker Deployment Guide

## Quick Start

### 1. Build and Run with Docker Compose

```bash
# Build and start the application
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the application
docker-compose down
```

The application will be available at http://localhost:3000

### 2. First-Time Setup

1. **Create an account**: Navigate to http://localhost:3000/auth/signup
2. **Login**: Use your credentials to login
3. **Configure API keys**: Go to Settings and add your Twitter, Bluesky, and Mastodon credentials

### 3. Environment Variables

Create a `.env` file or use the provided `.env.docker` as a template:

```bash
# Copy the template
cp .env.docker .env

# Edit with your values
nano .env
```

**Required Variables:**
- `NEXTAUTH_SECRET`: Generate with `openssl rand -base64 32`
- `NEXTAUTH_URL`: Your app URL (http://localhost:3000 for local, https://yourdomain.com for production)

### 4. Using Custom Environment File

```bash
docker-compose --env-file .env.docker up -d
```

## Production Deployment

### 1. Update Environment Variables

```bash
# Generate a secure secret
openssl rand -base64 32

# Update .env with production values
NEXTAUTH_SECRET=your-generated-secret-here
NEXTAUTH_URL=https://yourdomain.com
```

### 2. Build for Production

```bash
# Build the image
docker-compose build

# Start in production mode
docker-compose up -d
```

### 3. Data Persistence

The SQLite database is persisted in a Docker volume named `prisma_data`. To backup:

```bash
# Create backup
docker run --rm -v comms_automate_prisma_data:/data -v $(pwd):/backup alpine tar czf /backup/prisma-backup.tar.gz -C /data .

# Restore backup
docker run --rm -v comms_automate_prisma_data:/data -v $(pwd):/backup alpine tar xzf /backup/prisma-backup.tar.gz -C /data
```

## Manual Docker Commands

### Build Image

```bash
docker build -t comms-automate .
```

### Run Container

```bash
docker run -d \
  --name comms-automate \
  -p 3000:3000 \
  -e NEXTAUTH_SECRET="your-secret-here" \
  -e NEXTAUTH_URL="http://localhost:3000" \
  -v prisma_data:/app/prisma \
  comms-automate
```

### View Logs

```bash
docker logs -f comms-automate
```

### Stop Container

```bash
docker stop comms-automate
docker rm comms-automate
```

## Health Check

The application includes a health check that pings the signin page every 30 seconds. Check health status:

```bash
docker-compose ps
```

## Troubleshooting

### Database Issues

If you encounter database errors:

```bash
# Enter the container
docker-compose exec app sh

# Run migrations manually
npx prisma migrate deploy

# Or push the schema
npx prisma db push
```

### Reset Database

```bash
# Stop the application
docker-compose down

# Remove the volume
docker volume rm comms_automate_prisma_data

# Restart
docker-compose up -d
```

### View Container Logs

```bash
# All logs
docker-compose logs

# Follow logs
docker-compose logs -f

# Specific service
docker-compose logs -f app
```

### Check Container Status

```bash
docker-compose ps
```

## Updating

```bash
# Pull latest code
git pull

# Rebuild and restart
docker-compose up -d --build
```

## Port Configuration

By default, the app runs on port 3000. To change:

```yaml
# In docker-compose.yml
ports:
  - "8080:3000"  # Maps host port 8080 to container port 3000
```

## Security Notes

1. **Always** change the default `NEXTAUTH_SECRET` in production
2. Use HTTPS in production (set `NEXTAUTH_URL=https://yourdomain.com`)
3. Keep your API credentials secure - they're stored in the database
4. Regular backups of the `prisma_data` volume are recommended

## Architecture

- **Application**: Next.js 16 with App Router
- **Database**: SQLite with Prisma ORM
- **Authentication**: NextAuth.js with credentials provider
- **API Integrations**: Twitter, Bluesky (AT Protocol), Mastodon
- **Container**: Node.js 20 Alpine (production-optimized)
