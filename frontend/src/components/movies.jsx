import { useState } from "react";
import { api } from "../api";
import "./movies.css";

export default function Movies() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search(e) {
    e.preventDefault();
    setError("");
    setMovie(null);
    setLoading(true);
    try {
      const data = await api(`/movies/search?q=${encodeURIComponent(query)}`);
      setResults(data);
      if (data.length === 0) setError("No movies found.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function open(imdbId) {
    setError("");
    setLoading(true);
    try {
      setMovie(await api(`/movies/${imdbId}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card movies">
      <h2>Movies</h2>

      {!movie && (
        <form onSubmit={search} className="row">
          <input placeholder="Search a movie..." value={query}
            onChange={(e) => setQuery(e.target.value)} />
          <button type="submit">Search</button>
        </form>
      )}

      {loading && <p className="muted">Loading...</p>}
      {error && <p className="error">{error}</p>}

      {!movie && results.map((m) => (
        <div key={m.imdb_id} className="movie-row" onClick={() => open(m.imdb_id)}>
          {m.poster ? <img src={m.poster} alt="" /> : <div className="no-poster">No image</div>}
          <div>
            <strong>{m.title}</strong>
            <div className="muted">{m.year}</div>
          </div>
        </div>
      ))}

      {movie && (
        <div className="movie-detail">
          <button className="link back" onClick={() => setMovie(null)}>← Back to results</button>
          <div className="movie-head">
            {movie.poster && <img src={movie.poster} alt={movie.title} />}
            <div>
              <h3>{movie.title} <span className="muted">({movie.year})</span></h3>
              <div className="imdb">
                ⭐ {movie.imdb_rating ?? "N/A"} / 10
                {movie.imdb_votes && <small> · {movie.imdb_votes} votes</small>}
              </div>
              <p className="muted">{[movie.genre, movie.runtime].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          {movie.plot && <p>{movie.plot}</p>}
          {movie.director && <p><b>Director:</b> {movie.director}</p>}
          {movie.actors && <p><b>Cast:</b> {movie.actors}</p>}

          <h4>User reviews</h4>
          {movie.reviews.length === 0 && <p className="muted">No reviews available.</p>}
          {movie.reviews.map((r, i) => (
            <div key={i} className="review">
              <strong>{r.author}</strong>
              {r.rating != null && <span className="pill medium">{r.rating}/10</span>}
              <p>{r.content}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
