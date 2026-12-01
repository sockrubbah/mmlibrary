import { Link } from "react-router-dom";
import SongPost from "../components/SongPost";
import "../styles/home.css";
import { useEffect, useState } from "react";
import Display from "../components/Display";

const API_LINK = "https://musicmultiversebackend.onrender.com";

const homeGenres = [
  { name: "Lo-fi", icon: "headphones.svg", curator: "@chillbeats" },
  { name: "Indie Rock", icon: "violin.svg", curator: "@indiemusic" },
  { name: "Jazz", icon: "microphone.svg", curator: "@jazzmaster" },
  { name: "Electronic", icon: "electronic.svg", curator: "@technozone" },
  { name: "Hip Hop", icon: "speaker.svg", curator: "@hiphopcentral" },
  { name: "Classical", icon: "classical.svg", curator: "@classical" }
];

function Home() {
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [randomSotd, setRandomSotd] = useState(null);

  useEffect(() => {
    async function fetchHomeData() {
      try {
        setLoading(true);
        const response = await fetch(`${API_LINK}/api/songs`);
        if (!response.ok) throw new Error("Failed to fetch songs");
        const data = await response.json();

        setSongs(data);

        if (data.length > 0) {
          const officialSotd = data.find((s) => s.song_of_the_day);
          const chosenSong = officialSotd || data[Math.floor(Math.random() * data.length)];
          setRandomSotd(chosenSong);
        }
      } catch (err) {
        console.error("Error loading home data:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchHomeData();
  }, []);

  return (
    <div className="page-home">
      <main>
        <section id="first-section">
          <div id="hero-text">
            <h1 id="main-text">
              Discover and share the infinite sounds of the Music Multiverse.
            </h1>
            <p>
              Explore a vast library of songs, connect with fellow listeners,
              and find your next favorite track.
            </p>

            <div id="searchbar">
              <div id="search-symbol">🔍︎</div>
              <div className="static-field">
                Search for a song, artist, or playlist...
              </div>
            </div>
          </div>

          <Display />
        </section>

        <section className="section-header">
          <p>SONG OF THE DAY</p>
        </section>

        <section className="homepage-content">
          <div id="sotd-content">
            {loading && <p>Loading featured track...</p>}
            {error && <p style={{ color: "red" }}>Error: {error}</p>}

            {!loading && randomSotd && (
              <div>
                <SongPost song={randomSotd} apiLink={API_LINK} />
              </div>
            )}
          </div>
        </section>

        <section className="section-header">
          <p>EXPLORE GENRES</p>
          <span id="browse-button">
            <Link to="/browse">browse →</Link>
          </span>
        </section>

        <section className="genre-content">
          {homeGenres.map((genre) => (
            <div className="genre-box" key={genre.name}>
              <Link
                className="genre-icon-button"
                to={`/browse?genre=${encodeURIComponent(genre.name)}`}
                aria-label={`Browse ${genre.name} songs`}>
                <img
                  className="genre-icon"
                  src={`${API_LINK}/images/${genre.icon}`}
                  alt=""/>
              </Link>
              <h3>{genre.name}</h3>
              <p className="genre-desc">Shared by {genre.curator}</p>
            </div>
          ))}
        </section>

        <section className="section-header">
          <p>COMMINGLE</p>
          <span id="commingle-browse-button">
            <Link to="/commingle">browse →</Link>
          </span>
        </section>

        <section className="commingle-content">
          <div id="left-commingle">
            <h1>Join the Commingle</h1>
            <p>
              Commingle is a live listening party where users share and
              discover music together in real time. Drop into a room, share
              your favorite tracks, and vibe with the community.
            </p>
            <Link id="enter-commingle" to="/commingle">
              ▷ Enter Commingle
            </Link>
          </div>

          <div id="right-commingle">
            <div id="right-commingle-header">
              <h3>
                The Daily Groove
                <br />
                <span id="listener-count">1,240 listeners</span>
              </h3>
              <p>LIVE NOW</p>
            </div>

            <div id="commingle-song-group">
              <img
                id="live-image"
                src={`${API_LINK}/images/note.svg`}
                alt="Music note"
              />

              <div id="commingle-live-info">
                <h3>{randomSotd?.song_name || "No featured track"}</h3>
                <p>{randomSotd?.song_artist || ""}</p>
              </div>
            </div>

            <p id="commingle-participants">
              Active participants:
              <img
                className="commingle-icon"
                src={`${API_LINK
                  }/images/commingle_sample.svg`}
                alt="Listening group icons" />
            </p>
          </div>
        </section>

        <div id="share-a-song-footer">
          <h3>Help Contribute To The Multiverse</h3>
          <p>
            Share your music with others by uploading your first song!
          </p>
          <Link id="upload-first-track" to="/share">
            Upload Your First Track!
          </Link>
        </div>
      </main>
    </div>
  );
}

export default Home;