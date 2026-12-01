import { Link, useSearchParams } from "react-router-dom";
import SongPost from "../components/SongPost";
import "../styles/browse.css";
import { useEffect, useState } from "react";

const API_LINK = "https://musicmultiversebackend.onrender.com";

const browseGenres = [
  "All Genres",
  "Lo-fi",
  "Indie Rock",
  "Jazz",
  "Electronic",
  "Hip Hop",
  "Classical",
  "Ambient",
  "Post-Punk",
  "Shoegaze",
  "Hyperpop",
  "UK Garage",
  "IDM",
  "Acid House",
  "Slowcore",
  "Dreampop"
];

function normalizeGenre(genre) {
  return genre.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function getSpotifyEmbedUrl(link) {
  try {
    const url = new URL(link);

    if (
      url.protocol !== "https:" ||
      url.hostname !== "open.spotify.com"
    ) {
      return null;
    }

    const match = url.pathname.match(
      /^\/(?:intl-[a-zA-Z-]+\/)?track\/([a-zA-Z0-9]{22})\/?$/
    );

    return match
      ? `https://open.spotify.com/embed/track/${match[1]}`
      : null;
  } catch {
    return null;
  }
}

function Browse() {
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const searchTerm = searchParams.get("q") || "";
  const [radarPosts, setRadarPosts] = useState([]);
  const [radarLoading, setRadarLoading] = useState(true);
  const [radarError, setRadarError] = useState("");

  function changeSearch(event) {
    const value = event.target.value;

    setSearchParams((current) => {
      const next = new URLSearchParams(current);

      if (value) {
        next.set("q", value);
      } else {
        next.delete("q");
      }

      return next;
    }, { replace: true });
  }

  const requestedGenre = searchParams.get("genre");

  const selectedGenre = browseGenres.includes(requestedGenre)
    ? requestedGenre
    : "All Genres";

  function selectGenre(genre) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);

      if (genre === "All Genres") {
        next.delete("genre");
      } else {
        next.set("genre", genre);
      }

      return next;
    });
  }

  const filteredSongs = songs.filter((song) => {
    const songGenres = (song.song_genre || "")
      .split("/")
      .map(normalizeGenre);

    const matchesGenre =
      selectedGenre === "All Genres" ||
      songGenres.includes(normalizeGenre(selectedGenre));

    const username = (song.post?.username || "@anonymous")
      .toLowerCase()
      .replace(/^@/, "");

    const query = searchTerm
      .trim()
      .toLowerCase()
      .replace(/^@/, "");

    const matchesUsername = username.includes(query);

    return matchesGenre && matchesUsername;
  });

  useEffect(() => {
    async function fetchSongs() {
      try {
        setLoading(true);
        const response = await fetch(`${API_LINK}/api/songs`);

        if (!response.ok) {
          throw new Error("Failed to fetch songs from server.");
        }

        const data = await response.json();
        setSongs(data);
      } catch (err) {
        console.error("Error loading songs:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchSongs();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRadar() {
      try {
        const response = await fetch(
          `${API_LINK}/api/commingle/posts`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Could not load radar songs.");
        }

        const posts = await response.json();

        // Keep one post per Spotify track.
        const uniqueTracks = new Map();

        posts.forEach((post) => {
          const embedUrl = getSpotifyEmbedUrl(post.spotify_url);

          if (embedUrl && !uniqueTracks.has(embedUrl)) {
            uniqueTracks.set(embedUrl, {
              ...post,
              embedUrl
            });
          }
        });

        const candidates = [...uniqueTracks.values()];

        // Shuffle without changing the original posts.
        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));

          [candidates[i], candidates[j]] = [
            candidates[j],
            candidates[i]
          ];
        }

        setRadarPosts(candidates.slice(0, 2));
      } catch (error) {
        if (!controller.signal.aborted) {
          setRadarError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setRadarLoading(false);
        }
      }
    }

    loadRadar();

    return () => controller.abort();
  }, []);

  return (
    <div className="page-browse">
      <main>
        <section className="browse-hero">
          <div className="hero-copy">
            <p className="eyebrow">EDITOR'S SELECTION</p>
            <h1>
              The Sound of the
              <br />
              Digital Underground
            </h1>
            <p className="hero-description">
              Unearth the finest independent releases selected by a community
              of meticulous diggers. No corporate algorithms. Just pure human
              frequency.
            </p>

            <div className="hero-actions">
              <a className="primary-button" href="#recent-curations">
                Start Digging
              </a>
              <a className="secondary-button" href="#radar">
                Curator Rankings
              </a>
            </div>
          </div>

          <img
            className="hero-art"
            src={`${API_LINK}/images/digital-underground.svg`}
            alt="Abstract violet and blue sound waves with geometric shapes"/>
        </section>

        <section className="filter-bar">
          <div className="genre-filters">
            {browseGenres.map((genre) => (
              <button
                key={genre}
                className={selectedGenre === genre ? "selected" : ""}
                type="button"
                aria-pressed={selectedGenre === genre}
                onClick={() => selectGenre(genre)}>
                {genre}
              </button>
            ))}
          </div>

          <div className="track-search">
            <span aria-hidden="true">⌕</span>

            <input
              className="static-field"
              type="search"
              aria-label="Search posts by username"
              placeholder="Search by username..."
              value={searchTerm}
              onChange={changeSearch}/>
          </div>
        </section>

        <section className="browse-content">
          <div className="curations" id="recent-curations">
            <h2>Recent Curations</h2>

            <div id="song-box">
              {loading && <p>Loading tracks from the underground...</p>}
              {error && (
                <p role="alert" style={{ color: "red" }}>
                  Error: {error}
                </p>
              )}

              {!loading && !error && filteredSongs.length === 0 && (
                <p>No posts match your username and genre filters.</p>
              )}

              {!loading &&
                !error &&
                filteredSongs.map((song) => (
                  <div key={song._id} style={{ marginBottom: "20px" }}>
                    <SongPost
                      song={song}
                      apiLink={API_LINK}
                      layout="browse" />
                  </div>
                ))}
            </div>
          </div>

          <aside className="radar-column" id="radar">
            <h2>On the Radar</h2>
            <p>Random discoveries from Commingle.</p>

            {radarLoading && <p>Loading discoveries...</p>}

            {radarError && <p role="alert">{radarError}</p>}

            {!radarLoading && !radarError && radarPosts.length === 0 && (
              <p>No Spotify songs shared on Commingle yet.</p>
            )}

            {radarPosts.map((post) => (
              <article className="radar-song" key={post._id}>
                <h3>{post.username || "@anonymous"}</h3>
                <p className="radar-description">{post.text}</p>

                <iframe
                  title={`Spotify discovery from ${post.username || "@anonymous"}`}
                  src={post.embedUrl}
                  width="100%"
                  height="152"
                  style={{ border: 0, borderRadius: "12px" }}
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                  loading="lazy"/>
              </article>
            ))}

            <Link to="/commingle">Explore Commingle →</Link>
          </aside>
        </section>
      </main>
    </div>
  );
}

export default Browse;