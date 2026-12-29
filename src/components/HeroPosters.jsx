import { useEffect, useState } from "react";
import { getAnimeList } from "../api/anilist.js";

// Three fanned anime posters (most popular on AniList). Replaces the static hero.png.
// Reuses the same request as the main grid's first page, so it hits the cache (no extra API call).
const HeroPosters = () => {
  const [posters, setPosters] = useState(null); // null = loading, [] = failed

  useEffect(() => {
    let cancelled = false;
    getAnimeList({ query: "", genre: null, page: 1 })
      .then(({ items }) => !cancelled && setPosters(items.filter((a) => a.image).slice(0, 3)))
      .catch(() => !cancelled && setPosters([]));
    return () => {
      cancelled = true;
    };
  }, []);

  if (posters && posters.length < 3) {
    return <img src="./hero-img.png" alt="Hero Banner" />; // fallback if API is down
  }

  // order: left, center (biggest), right
  const slots = [
    { cls: "-rotate-6 translate-y-6 z-0 w-[30%]" },
    { cls: "z-10 w-[36%] scale-105" },
    { cls: "rotate-6 translate-y-6 z-0 w-[30%]" },
  ];
  // most popular goes in the middle
  const order = posters ? [posters[1], posters[0], posters[2]] : [null, null, null];

  return (
    <div className="flex items-center justify-center max-w-lg mx-auto pb-8 -space-x-4">
      {slots.map((slot, i) => {
        const anime = order[i];
        return (
          <div
            key={i}
            className={`${slot.cls} aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl shadow-black/60 bg-white/5 ${
              anime ? "" : "animate-pulse"
            }`}
          >
            {anime && (
              <img
                src={anime.image}
                alt={anime.title}
                className="!w-full !h-full !max-w-none object-cover !mx-0"
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default HeroPosters;
