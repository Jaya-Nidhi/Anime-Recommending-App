import { useState, useEffect } from "react";
import useDebouncedValue from "./hooks/useDebouncedValue.js";
import Search from "./components/Search.jsx";
import Spinner from "./components/Spinner.jsx";
import AnimeCard from "./components/AnimeCard.jsx";
import TrendingAnime from "./components/TrendingAnime.jsx";
import GenreFilter from "./components/GenreFilter.jsx";
import HeroPosters from "./components/HeroPosters.jsx";
import { getGenres, getTrending, getAnimeList } from "./api/anilist.js";

const App = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebouncedValue(searchTerm.trim(), 500);

  const [genres, setGenres] = useState([]);
  const [selectedGenre, setSelectedGenre] = useState(null); // genre name or null

  // Each result remembers which request it belongs to, so "loading" is simply
  // "the latest result isn't for the current genre/search yet".
  const [trendingResult, setTrendingResult] = useState({ key: null, items: [], error: "" });
  const trendingKey = String(selectedGenre);
  const trendingLoading = trendingResult.key !== trendingKey;

  const [listResult, setListResult] = useState({
    key: null,
    items: [],
    page: 1,
    hasNextPage: false,
    error: "",
  });
  const listKey = `${debouncedSearchTerm}|${selectedGenre}`;
  const isLoading = listResult.key !== listKey;
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Genre chips (once)
  useEffect(() => {
    let cancelled = false;
    getGenres()
      .then((list) => !cancelled && setGenres(list))
      .catch((error) => console.error(`Error fetching genres: ${error}`));
    return () => {
      cancelled = true;
    };
  }, []);

  // Trending row: refreshes whenever the genre changes
  useEffect(() => {
    let cancelled = false;
    getTrending({ genre: selectedGenre })
      .then((items) => !cancelled && setTrendingResult({ key: String(selectedGenre), items, error: "" }))
      .catch((error) => {
        console.error(`Error fetching trending anime: ${error}`);
        if (!cancelled) {
          setTrendingResult({
            key: String(selectedGenre),
            items: [],
            error: "Couldn't load trending anime. Please try again later.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedGenre]);

  // Main list: search + genre, always starts from page 1
  useEffect(() => {
    let cancelled = false;
    const key = `${debouncedSearchTerm}|${selectedGenre}`;
    getAnimeList({ query: debouncedSearchTerm, genre: selectedGenre, page: 1 })
      .then(({ items, hasNextPage }) => {
        if (cancelled) return;
        setListResult({
          key,
          items,
          page: 1,
          hasNextPage,
          error: items.length === 0 ? "No anime found" : "",
        });
      })
      .catch((error) => {
        console.error(`Error fetching anime: ${error}`);
        if (!cancelled) {
          setListResult({
            key,
            items: [],
            page: 1,
            hasNextPage: false,
            error: "Error fetching anime, please try again later",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearchTerm, selectedGenre]);

  const loadMore = async () => {
    setIsLoadingMore(true);
    try {
      const nextPage = listResult.page + 1;
      const { items, hasNextPage } = await getAnimeList({
        query: debouncedSearchTerm,
        genre: selectedGenre,
        page: nextPage,
      });
      setListResult((prev) => {
        const known = new Set(prev.items.map((a) => a.id));
        return {
          ...prev,
          items: [...prev.items, ...items.filter((a) => !known.has(a.id))],
          page: nextPage,
          hasNextPage,
        };
      });
    } catch (error) {
      console.error(`Error loading more anime: ${error}`);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const listTitle = debouncedSearchTerm
    ? `Results for "${debouncedSearchTerm}"`
    : selectedGenre
      ? `Popular ${selectedGenre} Anime`
      : "All Anime";

  return (
    <main>
      <div className="pattern"></div>
      <div className="wrapper">
        <header>
          <HeroPosters />
          <h1>
            Find <span className="text-gradient">Anime</span> You'll Love Without The Hassle
          </h1>
          <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        </header>

        <section className="trending">
          <h2>{selectedGenre ? `Trending in ${selectedGenre}` : "Trending Now"}</h2>
          <p className="trending-sub">Trending on AniList right now</p>
          <GenreFilter genres={genres} selected={selectedGenre} onSelect={setSelectedGenre} />
          <TrendingAnime
            items={trendingResult.items}
            isLoading={trendingLoading}
            error={trendingResult.error}
          />
        </section>

        <section className="all-anime">
          <h2 className="mt-[20px]">{listTitle}</h2>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : listResult.error ? (
            <p className="text-red-500">{listResult.error}</p>
          ) : (
            <>
              <ul>
                {listResult.items.map((anime) => (
                  <li key={anime.id}>
                    <AnimeCard anime={anime} />
                  </li>
                ))}
              </ul>
              {listResult.hasNextPage && (
                <div className="flex justify-center">
                  <button type="button" className="load-more" onClick={loadMore} disabled={isLoadingMore}>
                    {isLoadingMore ? "Loading..." : "Load more"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
};

export default App;
