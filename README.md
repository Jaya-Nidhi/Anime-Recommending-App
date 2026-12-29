# Anime Recommender
link: https://6b3371da7029ddb4046d33ed--animesuggestion.netlify.app/

React + Vite + Tailwind app that shows trending anime, lets you filter by genre, and search.

Data comes from the free [AniList GraphQL API](https://docs.anilist.co) (no API key, no account, no backend).

## Run

```bash
npm install
npm run dev
```

## How it works

- `src/api/anilist.js` – all API calls (throttled, retried on 429, cached).
- Trending row = AniList `TRENDING_DESC`; picking a genre chip shows "Trending in <genre>".
- Grid = most popular anime, filtered by the selected genre and/or search text.
