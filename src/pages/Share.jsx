import { useState } from "react";
import "../styles/share.css";

const API_LINK = "https://musicmultiversebackend.onrender.com";

const genres = [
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

function getSpotifyEmbedUrl(link) {
  try {
    const url = new URL(link);

    if (
      url.protocol !== "https:" ||
      url.hostname !== "open.spotify.com"
    ) {
      return null;
    }

    // For turning any spotify link a user submits into an iframe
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

function Share() {
  const [username, setUsername] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [description, setDescription] = useState("");
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [descriptors, setDescriptors] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const spotifyEmbedUrl = getSpotifyEmbedUrl(spotifyUrl);

  function toggleGenre(genre) {
    setSelectedGenres((current) =>
      current.includes(genre)
        ? current.filter((item) => item !== genre)
        : [...current, genre]
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!title.trim() || !description.trim()) {
      setError("Enter a track title and description.");
      return;
    }

    if (!spotifyEmbedUrl) {
      setError("Enter a valid Spotify song link.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_LINK}/api/songs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username: username.trim(),
          title: title.trim(),
          artist: artist.trim(),
          spotify_url: spotifyUrl.trim(),
          description: description.trim(),
          genres: selectedGenres,
          descriptors: descriptors
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        })
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));

        throw new Error(
          result.message || "Could not publish your song."
        );
      }

      setSuccess("Your song was published!");
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-share">
      <main>
        <section className="page-intro">
          <h1>Share a Record</h1>
          <p>
            Put your favorite new discoveries on the collective radar.
          </p>
        </section>

        <div className="share-layout">
          <form className="record-form" onSubmit={handleSubmit}>
            <fieldset disabled={submitting}>
              <section className="form-section">
                <h2>Song Info</h2>

                <label htmlFor="username">Username (optional)</label>
                <input
                  className="static-field"
                  id="username"
                  name="username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Leave blank to post anonymously"
                  maxLength={30}/>

                <label htmlFor="track-title">Track Title</label>
                <input
                  className="static-field"
                  id="track-title"
                  name="title"
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Enter the track title"
                  maxLength={200}
                  required />

                <label htmlFor="track-artist">Artist</label>
                <input
                  className="static-field"
                  id="track-artist"
                  name="artist"
                  type="text"
                  value={artist}
                  onChange={(event) => setArtist(event.target.value)}
                  placeholder="Enter the artist name"
                  maxLength={200} />

                <label htmlFor="spotify-url">
                  Spotify Song Link
                </label>
                <input
                  className="static-field"
                  id="spotify-url"
                  name="spotify_url"
                  type="url"
                  value={spotifyUrl}
                  onChange={(event) =>
                    setSpotifyUrl(event.target.value)
                  }
                  placeholder="https://open.spotify.com/track/..."
                  maxLength={2048}
                  required />

                <label htmlFor="track-description">
                  About the Track (Tell the community why you're
                  sharing this)
                </label>
                <textarea
                  className="static-field"
                  id="track-description"
                  name="description"
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  placeholder="What makes this track worth sharing?"
                  rows={5}
                  maxLength={3000}
                  required />
              </section>

              <section className="form-section genre-section">
                <h2>Classify Song</h2>
                <p>Select primary genres</p>

                <div className="genre-options">
                  {genres.map((genre) => (
                    <button
                      key={genre}
                      type="button"
                      aria-pressed={selectedGenres.includes(genre)}
                      onClick={() => toggleGenre(genre)}>
                      {genre}
                    </button>
                  ))}
                </div>

                <label htmlFor="descriptors">
                  Add custom descriptors (comma separated)
                </label>
                <input
                  className="static-field"
                  id="descriptors"
                  name="descriptors"
                  type="text"
                  value={descriptors}
                  onChange={(event) =>
                    setDescriptors(event.target.value)
                  }
                  placeholder="e.g., tape-hiss, raw-drums, lo-fi" />
              </section>

              <div className="form-actions">
                <button
                  className="publish-button"
                  type="submit">
                  {submitting
                    ? "Publishing..."
                    : "Publish Curated Song"}
                </button>
              </div>
            </fieldset>
            {error && <p role="alert">{error}</p>}
            {success && <p role="status">{success}</p>}
          </form>

          <aside className="preview-column">
            <h2>Visual Preview</h2>

            <section className="verification-card">
              <h3>{title || "Your track title"}</h3>
              {artist && <p>by {artist}</p>}
              <p>
                {description ||
                  "Your track description will appear here."}
              </p>
              {spotifyEmbedUrl ? (
                <iframe
                  title={`Spotify preview: ${title || "Selected song"}`}
                  src={spotifyEmbedUrl}
                  width="100%"
                  height="152"
                  style={{
                    border: 0,
                    borderRadius: "12px"
                  }}
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                  loading="lazy"/>
              ) : (
                <p>
                  Paste a Spotify song link to preview the player.
                </p>
              )}
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default Share;