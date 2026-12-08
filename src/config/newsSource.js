// Axios Chicago Local RSS feed configuration.
// No API key needed; fetched via AllOrigins CORS proxy for browser requests.
export const NEWS_SOURCE = {
  name: 'Axios Chicago',
  rssUrl: 'https://api.axios.com/feed/audience/chicago',
  proxyUrl:
    'https://api.allorigins.win/raw?url=https://api.axios.com/feed/audience/chicago',
  requiresApiKey: false,
  format: 'rss+xml',
};
