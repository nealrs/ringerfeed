# Ringer RSS Feed

A Node.js server that provides an RSS feed for articles from The Ringer.

## Features

- Fetches latest articles from The Ringer
- Converts them into a standard RSS feed format
- Includes health check endpoint
- Auto-restart capability on errors
- Dockerized for easy deployment

## Prerequisites

- Docker and Docker Compose

## Installation & Running

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd ringerfeed
   ```

2. Build and run with Docker Compose:
   ```bash
   docker-compose up -d
   ```

The server will be available at:
- RSS Feed: http://localhost:3000
- Health Check: http://localhost:3000/health

## Docker Management

- View logs:
  ```bash
  docker-compose logs -f
  ```

- Stop the server:
  ```bash
  docker-compose down
  ```

- Rebuild and restart:
  ```bash
  docker-compose up -d --build
  ```

## Development

To run without Docker for development:

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   node server.js
   ```

## Health Check

The server includes a health check endpoint at `/health` that returns:
```json
{
  "status": "healthy"
}
```

This endpoint is used by Docker to monitor the container's health.