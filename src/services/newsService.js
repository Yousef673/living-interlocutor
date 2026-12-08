import axios from 'axios';
import { NEWS_SOURCE } from '../config/newsSource';

function stripHtmlAndTruncate(rawHtml, maxLength = 220) {
  if (!rawHtml) return '';
  try {
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    const cleanText = (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
    if (cleanText.length <= maxLength) return cleanText;
    return `${cleanText.slice(0, maxLength - 1).trimEnd()}…`;
  } catch {
    return rawHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength);
  }
}

function getTagText(parent, tagName) {
  const directChild = Array.from(parent.children).find(
    (child) => child.tagName.toLowerCase() === tagName.toLowerCase()
  );
  if (directChild) return directChild.textContent?.trim() || '';
  const el = parent.querySelector(tagName);
  return el?.textContent?.trim() || '';
}

function parseRssXml(xmlText, limit) {
  if (typeof xmlText !== 'string' || !xmlText.trim()) {
    throw new Error('Empty RSS response received.');
  }

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
  const parserError = xmlDoc.querySelector('parsererror');
  if (parserError) {
    throw new Error('Failed to parse RSS XML feed.');
  }

  const itemNodes = Array.from(xmlDoc.querySelectorAll('item'));
  if (itemNodes.length === 0) {
    throw new Error('No news items found in Axios Chicago feed.');
  }

  const seenKeys = new Set();
  const parsedItems = [];

  for (const item of itemNodes) {
    const title = getTagText(item, 'title') || 'Untitled Chicago Story';
    const link = getTagText(item, 'link') || NEWS_SOURCE.rssUrl;
    const dedupeKey = `${title.toLowerCase()}::${link.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const pubDate = getTagText(item, 'pubDate');
    const rawDescription = getTagText(item, 'description');
    const description = stripHtmlAndTruncate(rawDescription);

    parsedItems.push({
      id: `news-${Date.now()}-${parsedItems.length}`,
      title,
      link,
      pubDate,
      description,
      sourceName: NEWS_SOURCE.name,
    });

    if (parsedItems.length >= limit) break;
  }

  return parsedItems;
}

async function fetchXmlText(url, timeout) {
  const response = await axios.get(url, {
    responseType: 'text',
    timeout,
  });
  return response.data;
}

export async function fetchChicagoNews(limit = 3) {
  // Primary: AllOrigins CORS proxy requested for browser fetches.
  // Fallback: Vite dev proxy to api.axios.com if AllOrigins returns 5xx/timeout.
  try {
    const xmlText = await fetchXmlText(NEWS_SOURCE.proxyUrl, 12000);
    return parseRssXml(xmlText, limit);
  } catch (primaryErr) {
    try {
      const fallbackXml = await fetchXmlText('/api/chicago-rss', 12000);
      return parseRssXml(fallbackXml, limit);
    } catch {
      throw primaryErr;
    }
  }
}
