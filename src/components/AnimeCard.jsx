const AnimeCard = ({ anime: { title, score, image, type, year, url } }) => {
  return (
    <a className="anime-card block" href={url} target="_blank" rel="noreferrer">
      <img src={image || "./No-Poster.png"} alt={title} loading="lazy" />
      <div className="mt-4">
        <h3>{title}</h3>
        <div className="content">
          <div className="rating">
            <img src="star.svg" alt="Star Icon" />
            <p>{score ? score.toFixed(1) : "N/A"}</p>
          </div>
          <span>•</span>
          <p className="lang">{type || "N/A"}</p>
          <span>•</span>
          <p className="year">{year || "N/A"}</p>
        </div>
      </div>
    </a>
  );
};

export default AnimeCard;
