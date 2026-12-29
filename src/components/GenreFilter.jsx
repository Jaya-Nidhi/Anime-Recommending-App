const GenreFilter = ({ genres, selected, onSelect }) => {
  return (
    <div className="genre-chips">
      <button
        type="button"
        className={`genre-chip ${selected === null ? "active" : ""}`}
        aria-pressed={selected === null}
        onClick={() => onSelect(null)}
      >
        All
      </button>
      {genres.map((genre) => (
        <button
          key={genre}
          type="button"
          className={`genre-chip ${selected === genre ? "active" : ""}`}
          aria-pressed={selected === genre}
          onClick={() => onSelect(genre)}
        >
          {genre}
        </button>
      ))}
    </div>
  );
};

export default GenreFilter;
