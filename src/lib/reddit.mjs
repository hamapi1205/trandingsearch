import { env } from './config.mjs';

function parseSubredditConfig(value) {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [name, category = 'general'] = entry.split(':').map((part) => part.trim());
      return { name, category };
    })
    .filter((item) => item.name);
}

function redditUrl(subreddit) {
  const name = encodeURIComponent(subreddit);
  return `https://www.reddit.com/r/${name}/top.json?t=day&limit=15`;
}

function summarize(post) {
  const text = post.selftext || post.title || '';
  return text.replace(/\s+/g, ' ').trim().slice(0, 360);
}

export async function fetchRedditTrends() {
  const configs = parseSubredditConfig(env.redditSubreddits);
  const results = [];

  for (const config of configs) {
    const response = await fetch(redditUrl(config.name), {
      headers: {
        'User-Agent': 'trendbridge-ai-mvp/0.1 by local-user'
      }
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Reddit ${config.name} ${response.status}: ${text.slice(0, 240)}`);
    }

    const json = await response.json();
    const children = json?.data?.children || [];

    for (const child of children) {
      const post = child.data;
      if (!post) continue;
      if (post.over_18 || post.stickied || post.pinned) continue;
      if (Number(post.ups || 0) < env.redditMinUpvotes) continue;

      results.push({
        source: 'reddit',
        source_id: post.id,
        title: post.title,
        summary: summarize(post),
        url: post.url?.startsWith('http')
          ? post.url
          : `https://www.reddit.com${post.permalink}`,
        category: config.category,
        author: post.author || '',
        score: Number(post.ups || 0),
        comments: Number(post.num_comments || 0),
        raw: {
          subreddit: config.name,
          permalink: `https://www.reddit.com${post.permalink}`,
          created_utc: post.created_utc,
          upvote_ratio: post.upvote_ratio
        },
        collected_at: new Date().toISOString()
      });
    }
  }

  const seen = new Set();
  return results
    .filter((item) => {
      const key = item.url || `${item.source}:${item.source_id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .toSorted((a, b) => Number(b.score || 0) - Number(a.score || 0));
}
