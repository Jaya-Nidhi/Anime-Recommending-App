// AniList public GraphQL API: https://docs.anilist.co (no API key needed).
// Requests go through a small queue that spaces them out, retries when
// AniList answers 429 (rate limited) and caches results for the session.

const ENDPOINT = "https://graphql.anilist.co";
const MIN_GAP_MS = 700;
const PAGE_SIZE = 24;
const TRENDING_SIZE = 10;

const cache = new Map();
let queue = Promise.resolve();
let lastRequestAt = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const enqueue = (task) => {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
};

const request = (query, variables = {}) => {
  const body = JSON.stringify({ query, variables });
  if (cache.has(body)) return cache.get(body);

  const promise = enqueue(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const wait = lastRequestAt + MIN_GAP_MS - Date.now();
      if (wait > 0) await sleep(wait);
      lastRequestAt = Date.now();

      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body,
      });

      if (response.status === 429 || response.status >= 500) {
        const retryAfter = Number(response.headers.get("Retry-After"));
        await sleep((retryAfter > 0 ? retryAfter : attempt + 1) * 1000);
        continue;
      }

      const json = await response.json().catch(() => ({}));
      if (!response.ok || json.errors) {
        throw new Error(json.errors?.[0]?.message || `AniList request failed (${response.status})`);
      }
      return json.data;
    }
    throw new Error("AniList is busy right now, please try again in a moment.");
  });

  cache.set(body, promise);
  promise.catch(() => cache.delete(body)); // never cache failures
  return promise;
};

const MEDIA_FIELDS = `
  id
  title { romaji english }
  coverImage { large extraLarge }
  averageScore
  format
  seasonYear
  startDate { year }
  siteUrl
`;

const MEDIA_QUERY = `
  query ($page: Int, $perPage: Int, $search: String, $genre: String, $sort: [MediaSort]) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { hasNextPage }
      media(type: ANIME, isAdult: false, search: $search, genre: $genre, sort: $sort) {
        ${MEDIA_FIELDS}
      }
    }
  }
`;

const normalizeAnime = (a) => ({
  id: a.id,
  title: a.title?.english || a.title?.romaji,
  image: a.coverImage?.extraLarge || a.coverImage?.large || null,
  score: a.averageScore ? a.averageScore / 10 : null, // AniList scores are 0-100
  type: a.format ? a.format.replace(/_/g, " ") : null,
  year: a.seasonYear || a.startDate?.year || null,
  url: a.siteUrl,
});

const dedupe = (list) => {
  const seen = new Set();
  return list.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};

// Genre names straight from AniList (adult-only "Hentai" is left out).
export const getGenres = async () => {
  const data = await request("query { GenreCollection }");
  return (data.GenreCollection || []).filter((g) => g !== "Hentai").sort();
};

// Trending = AniList's own TRENDING_DESC ranking. Pass a genre for "trending in <genre>".
export const getTrending = async ({ genre } = {}) => {
  const data = await request(MEDIA_QUERY, {
    page: 1,
    perPage: TRENDING_SIZE,
    genre: genre || undefined,
    sort: ["TRENDING_DESC"],
  });
  return dedupe(data.Page.media.map(normalizeAnime));
};

// Search and/or browse by genre. Without a query it's sorted by popularity.
export const getAnimeList = async ({ query = "", genre, page = 1 } = {}) => {
  const data = await request(MEDIA_QUERY, {
    page,
    perPage: PAGE_SIZE,
    search: query || undefined,
    genre: genre || undefined,
    sort: query ? ["SEARCH_MATCH", "POPULARITY_DESC"] : ["POPULARITY_DESC"],
  });
  return {
    items: dedupe(data.Page.media.map(normalizeAnime)),
    hasNextPage: Boolean(data.Page.pageInfo?.hasNextPage),
  };
};
