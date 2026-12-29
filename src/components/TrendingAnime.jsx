import Spinner from "./Spinner.jsx";

const TrendingAnime = ({ items, isLoading, error }) => {
  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }
  if (error) return <p className="text-red-500 mt-6">{error}</p>;
  if (!items.length) {
    return <p className="text-gray-100 mt-6">Nothing is airing in this genre right now.</p>;
  }

  return (
    <ul>
      {items.map((anime, index) => (
        <li key={anime.id}>
          <p>{index + 1}</p>
          <a href={anime.url} target="_blank" rel="noreferrer" title={anime.title}>
            <img src={anime.image || "./No-Poster.png"} alt={anime.title} />
          </a>
        </li>
      ))}
    </ul>
  );
};

export default TrendingAnime;
