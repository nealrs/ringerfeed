const express = require('express');
const fetch = require('node-fetch');
const { Feed } = require('feed');

const app = express();
const port = process.env.PORT || 3000;

const RINGER_API_URL = "https://wp.theringer.com/graphql";
const RINGER_BASE_URL = "https://theringer.com";
const QUERY = `query=query LATEST_POSTS($limit: Int! $after: String $medium: String $categories: [String] $creators: [String] $toDate: String $fromDate: String) { contentNodes( where: {type: ["episode" "post"] beforeReleaseDate: $toDate afterReleaseDate: $fromDate topics: $categories creators: $creators medium: $medium orderby: {field: RELEASE_DATE order: DESC}} after: $after first: $limit ) { pageInfo { hasNextPage hasPreviousPage startCursor endCursor } nodes { ... on Post { ...PostFragment } ... on Episode { ...EpisodeFragment } } } } fragment EpisodeFragment on Episode { __typename id title uri status databaseId alternativeTitleDesc { titleSmall titleMedium } episodeSettings { releaseDate isLive watchTime spotifyId youtubeId url primaryPlayAction medium { nodes { __typename name slug } } primaryTopic { __typename nodes { ...CategoryFragment } } show { node { ... on Show { __typename title alternativeTitleDesc { titleSmall titleMedium } uri id featuredImage { node { ...ImageFragment } } } } } } episodeContent { teaser { node { altText mediaItemUrl mimeType mediaDetails { height width } } } showLogoOverride { node { ...ImageFragment } } } featuredImage { node { ...ImageFragment } } categories { nodes { ...CategoryFragment } } } fragment ImageFragment on MediaItem { id altText caption credits mediaType sourceUrl srcSet focalpointX focalpointY croppedImageUrl mediaDetails { height width } } fragment CategoryFragment on Category { __typename id parentId slug name uri description } fragment PostFragment on Post { __typename id title excerpt uri databaseId dateGmt articleSettings { creators { nodes { ... on Creator { id name uri creatorSettings { image { node { ...ImageFragment } } } } } } releaseDate readTime primaryTopic { nodes { ...CategoryFragment } } } alternativeTitleDesc { titleSmall titleMedium } featuredImage { node { ...ImageFragment } } }`;
const VARIABLES = {
  limit: 100,
  medium: "article",
  categories: ["better-call-saul", "big-little-lies", "books", "dc", "dune", "game-of-thrones", "house-of-the-dragon", "john-wick", "marvel", "media", "movies", "music", "oral-history", "oscars", "pop-culture", "severance", "star-wars", "stranger-things", "succession", "survivor", "tech", "the-bear", "the-last-of-us", "the-mandalorian", "the-white-lotus", "true-detective", "tv", "video-games", "watchmen", "westworld", "yellowjackets", "features"],
  creators: [],
  fromDate: "",
  toDate: ""
};

async function fetchRingerData() {
  const response = await fetch(`${RINGER_API_URL}?${QUERY}&variables=${encodeURIComponent(JSON.stringify(VARIABLES))}&operationName=LATEST_POSTS`);
  const data = await response.json();
  return data;
}

function generateRSSFeed(data) {
  const FEED_URL = 'https://rss.neal.rs/ringer';
  
  const feed = new Feed({
    title: "The Ringer RSS Feed",
    description: "Latest articles from The Ringer",
    id: FEED_URL,
    link: RINGER_BASE_URL,
    language: "en",
    favicon: `${RINGER_BASE_URL}/favicon.ico`,
    copyright: `All rights reserved ${new Date().getFullYear()}, The Ringer`,
    updated: new Date(),
    generator: "Ringer RSS Feed Generator",
    feed: FEED_URL,
    feedLinks: {
      rss2: FEED_URL,
      atom: FEED_URL
    }
  });

  const posts = data?.data?.contentNodes?.nodes || [];
  
  posts.forEach(post => {
    if (post.__typename === 'Post') {
      const date = post.dateGmt ? new Date(post.dateGmt) : new Date(post.articleSettings?.releaseDate);
      const postUrl = `${RINGER_BASE_URL}${post.uri}`;
      
      feed.addItem({
        title: post.title,
        id: postUrl, // Using the full URL as the guid
        guid: postUrl,
        link: postUrl,
        description: post.excerpt,
        date: date,
        image: post.featuredImage?.node?.sourceUrl,
        author: post.articleSettings?.creators?.nodes?.map(creator => ({
          name: creator.name
        })) || []
      });
    }
  });

  return feed;
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy' });
});

// Main RSS feed route with error handling
app.get('/', async (req, res) => {
  try {
    const data = await fetchRingerData();
    const feed = generateRSSFeed(data);
    res.type('application/xml');
    res.send(feed.rss2());
  } catch (error) {
    console.error('Error in main route:', error);
    res.status(500).send('Internal Server Error');
    
    // Restart the server on error
    console.log('Restarting server...');
    setTimeout(() => {
      process.exit(1); // This will trigger the process manager to restart the server
    }, 1000);
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).send('Internal Server Error');
});

// Start the server
const server = app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Attempt graceful shutdown
  server.close(() => {
    process.exit(1); // This will trigger the process manager to restart the server
  });
});