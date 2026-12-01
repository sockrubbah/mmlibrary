import { Link, useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import SongPost from "../components/SongPost";
import "../styles/post.css";

const API_LINK = "https://musicmultiversebackend.onrender.com";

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

// for ensuring links can show up correctly as an embed
const SPOTIFY_TRACK_PATTERN =
  /^https:\/\/open\.spotify\.com\/(?:intl-[a-zA-Z-]+\/)?track\/[a-zA-Z0-9]{22}\/?(?:\?[^#\s]*)?$/;

function validateEdit(data) {
  if (!data.title || data.title.length > 200) {
    return "Enter a track title between 1 and 200 characters.";
  }

  if (data.artist.length > 200) {
    return "Artist must be 200 characters or fewer.";
  }

  if (data.description.length > 3000) {
    return "Description must be 3000 characters or fewer.";
  }

  if (
    data.spotify_url.length > 2048 ||
    (data.spotify_url &&
      (!SPOTIFY_TRACK_PATTERN.test(data.spotify_url) ||
        !getSpotifyEmbedUrl(data.spotify_url)))
  ) {
    return "Enter a standard Spotify song link or leave it blank.";
  }

  return "";
}

function Post() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [song, setSong] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    artist: "",
    description: "",
    spotify_url: ""
  });
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const [replyUsername, setReplyUsername] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState("");

  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteToken, setDeleteToken] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!deleted) return;

    const timer = setTimeout(() => {
      navigate("/browse", { replace: true });
    }, 3000);

    return () => clearTimeout(timer);
  }, [deleted, navigate]);

  useEffect(() => {
    let ignore = false;

    async function loadSong() {
      setLoading(true);
      setError("");
      setSong(null);

      try {
        const response = await fetch(`${API_LINK}/api/songs`);

        if (!response.ok) {
          throw new Error("Could not load the post.");
        }

        const songs = await response.json();

        const selectedSong = songs.find(
          (item) => String(item._id) === id
        );

        if (!selectedSong) {
          throw new Error("Post not found.");
        }

        if (!ignore) {
          setSong(selectedSong);
        }
      } catch (error) {
        if (!ignore) {
          setError(error.message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadSong();

    return () => {
      ignore = true;
    };
  }, [id]);

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => setNotice(""), 3000);

    return () => clearTimeout(timer);
  }, [notice]);

  async function handleDelete(event) {
    event.preventDefault();
    setDeleteError("");

    if (!deleteToken.trim()) {
      setDeleteError("Enter your admin deletion token.");
      return;
    }

    if (!window.confirm("Permanently delete this post?")) {
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch(`${API_LINK}/api/songs/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${deleteToken.trim()}`
        }
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message || "Could not delete the post."
        );
      }

      setDeleteToken("");
      setDeleted(true);
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeleting(false);
    }
  }

  function startEditing() {
    setEditForm({
      title: song.song_name || "",
      artist: song.song_artist || "",
      description: song.song_description || song.post?.text || "",
      spotify_url: song.spotify_url || ""
    });

    setEditError("");
    setEditing(true);
  }

  function changeEditField(event) {
    const { name, value } = event.target;

    setEditForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  async function handleEdit(event) {
    event.preventDefault();
    setEditError("");
    setNotice("");

    const data = {
      title: editForm.title.trim(),
      artist: editForm.artist.trim(),
      description: editForm.description.trim(),
      spotify_url: editForm.spotify_url.trim()
    };

    const validationError = validateEdit(data);

    if (validationError) {
      setEditError(validationError);
      return;
    }

    if (!deleteToken.trim()) {
      setEditError("Enter your admin token.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_LINK}/api/songs/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${deleteToken.trim()}`
        },
        body: JSON.stringify(data)
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || "Could not update post.");
      }

      // Preserve comments that may have been added while saving.
      setSong((current) => ({
        ...current,
        song_name: result.song_name,
        song_artist: result.song_artist,
        song_description: result.song_description,
        spotify_url: result.spotify_url,
        post: {
          ...current.post,
          text: result.post?.text
        }
      }));

      setEditing(false);
      setNotice("Post updated!");
    } catch (error) {
      setEditError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleReply(event) {
    event.preventDefault();
    setReplyError("");
    setNotice("");

    if (!replyText.trim()) {
      setReplyError("Enter a comment.");
      return;
    }

    const username = replyUsername.trim();

    if (
      username &&
      !/^@?[a-zA-Z0-9_]{1,30}$/.test(username)
    ) {
      setReplyError(
        "Username must contain 1–30 letters, numbers, or underscores, with an optional @."
      );
      return;
    }

    if (replyText.trim().length > 1500) {
      setReplyError("Your reply must be 1500 characters or fewer.");
      return;
    }
    setReplying(true);

    try {
      const response = await fetch(
        `${API_LINK}/api/songs/${id}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            username: replyUsername.trim(),
            text: replyText.trim()
          })
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || "Could not post reply.");
      }

      setSong((current) => ({
        ...current,
        comments: [...(current.comments || []), result]
      }));

      setReplyText("");
      setNotice("Reply posted!");
    } catch (error) {
      setReplyError(error.message);
    } finally {
      setReplying(false);
    }
  }

  if (deleted) {
    return (
      <main className="post-deleted-message">
        <div role="status">
          <h1>Post deleted successfully.</h1>
          <p>Returning to Browse in 3 seconds...</p>
        </div>

        <Link to="/browse">Go to Browse now →</Link>
      </main>
    );
  }

  if (loading) {
    return <p>Loading post...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  const comments = song.comments || [];

  const spotifyEmbedUrl = getSpotifyEmbedUrl(song.spotify_url);

  return (
    <div className="page-post">
      <main>
        <section className="page-heading">
          <p>
            <Link to="/commingle">Commingle Feed</Link>
            {" "}<span>/</span> Post Details
          </p>
          <h1>Record Discovery</h1>
        </section>

        <div className="post-layout">
          <div className="main-column">
            <SongPost song={song} apiLink={API_LINK} layout="post" />
            {spotifyEmbedUrl && (
              <section className="spotify-player">
                <iframe
                  title={`Listen to ${song.song_name || "this song"} on Spotify`}
                  src={spotifyEmbedUrl}
                  width="100%"
                  height="152"
                  style={{
                    border: 0,
                    borderRadius: "12px"
                  }}
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                  loading="lazy" />
              </section>
            )}

            <details className="post-management">
              <summary>Manage post</summary>

              <div className="management-panel">
                <h3>Post management</h3>
                <p className="management-description">
                  Enter the admin password to edit or delete this post.
                </p>

                <label htmlFor="admin-token">Admin token</label>
                <input
                  id="admin-token"
                  className="management-token"
                  type="password"
                  value={deleteToken}
                  onChange={(event) => setDeleteToken(event.target.value)}
                  placeholder="Enter your token"
                  autoComplete="off"
                  disabled={saving || deleting} />

                <div className="management-actions">
                  <button
                    className="management-edit"
                    type="button"
                    onClick={startEditing}
                    disabled={editing || saving || deleting}>
                    Edit Post
                  </button>

                  <form onSubmit={handleDelete}>
                    <button
                      className="management-delete"
                      type="submit"
                      disabled={saving || deleting || !deleteToken.trim()}>
                      {deleting ? "Deleting..." : "Delete Post"}
                    </button>
                  </form>
                </div>

                {deleteError && <p role="alert">{deleteError}</p>}

                {editing && (
                  <form className="edit-post-form" onSubmit={handleEdit}>
                    <p>Use the admin token entered above to save changes.</p>

                    <label htmlFor="edit-title">Track title</label>
                    <input
                      id="edit-title"
                      name="title"
                      value={editForm.title}
                      onChange={changeEditField}
                      maxLength={200}
                      disabled={saving}
                      required />

                    <label htmlFor="edit-artist">Artist</label>
                    <input
                      id="edit-artist"
                      name="artist"
                      value={editForm.artist}
                      onChange={changeEditField}
                      maxLength={200}
                      disabled={saving} />

                    <label htmlFor="edit-description">Description</label>
                    <textarea
                      id="edit-description"
                      name="description"
                      value={editForm.description}
                      onChange={changeEditField}
                      rows={5}
                      maxLength={3000}
                      disabled={saving} />

                    <label htmlFor="edit-spotify">Spotify song link</label>
                    <input
                      id="edit-spotify"
                      name="spotify_url"
                      type="url"
                      value={editForm.spotify_url}
                      onChange={changeEditField}
                      maxLength={2048}
                      disabled={saving} />

                    <button
                      type="submit"
                      disabled={saving || deleting || !deleteToken.trim()}>
                      {saving ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      disabled={saving}>
                      Cancel
                    </button>

                    {editError && <p role="alert">{editError}</p>}
                  </form>
                )}
              </div>
            </details>
            {notice && <p role="status">{notice}</p>}
            <section className="discussion">
              <div className="discussion-heading">
                <h2>
                  Discussion ({comments.length}{" "}
                  {comments.length === 1 ? "Reply" : "Replies"})
                </h2>
              </div>

              <form className="reply-form" onSubmit={handleReply}>
                <label htmlFor="reply-username">Username (optional)</label>
                <input
                  className="static-field"
                  id="reply-username"
                  value={replyUsername}
                  onChange={(event) => setReplyUsername(event.target.value)}
                  placeholder="Leave blank for anonymous"
                  maxLength={31}
                  disabled={replying} />

                <label htmlFor="reply-text">Your reply</label>
                <textarea
                  className="static-field"
                  id="reply-text"
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  placeholder="Write a reply..."
                  rows={4}
                  maxLength={1500}
                  disabled={replying}
                  required />

                <div className="reply-actions">
                  <button
                    type="submit"
                    disabled={replying || !replyText.trim()}>
                    {replying ? "Posting..." : "Post Reply"}
                  </button>
                </div>

                {replyError && <p role="alert">{replyError}</p>}
              </form>

              {comments.length === 0 ? (
                <p>No comments.</p>
              ) : (
                comments.map((comment, index) => (
                  <article
                    className="comment"
                    key={comment._id || index}>
                    <header>
                      {comment.user_picture && (
                        <img
                          src={
                            new URL(
                              comment.user_picture,
                              `${API_LINK}/`
                            ).href
                          }
                          alt={`${comment.username || "User"} profile`} />
                      )}

                      <div>
                        <h3>{comment.username || "Unknown user"}</h3>
                        <time>{comment.time}</time>
                      </div>
                    </header>

                    <p>{comment.text}</p>
                  </article>
                ))
              )}
            </section>
          </div>

          <aside className="sidebar">
            <section className="follow-card">
              <h2>Diggers to Follow</h2>

              <article>
                <img
                  src={`${API_LINK
                    }/images/acid-jerk.svg`}
                  alt="Acid Jerk profile picture" />
                <div>
                  <h3>@acid_jerk</h3>
                  <p>Rare vinyl &amp; house digger.</p>
                </div>
                <button type="button">Follow</button>
              </article>

              <article>
                <img
                  src={`${API_LINK
                    }/images/shoegazer-99.svg`}
                  alt="Shoegazer 99 profile picture" />
                <div>
                  <h3>@shoegazer_99</h3>
                  <p>Wall of sound archivist.</p>
                </div>
                <button type="button">Follow</button>
              </article>
            </section>

            <section className="trending">
              <h2>Trending Waves</h2>
              <ul>
                <li>
                  <strong>#Shoegaze</strong>
                  <span>1.2k tracks</span>
                </li>
                <li>
                  <strong>#Breakcore</strong>
                  <span>840 tracks</span>
                </li>
                <li>
                  <strong>#Ethereal</strong>
                  <span>620 tracks</span>
                </li>
                <li>
                  <strong>#IDM</strong>
                  <span>590 tracks</span>
                </li>
                <li>
                  <strong>#Ambient</strong>
                  <span>480 tracks</span>
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </main>

      <footer className="site-footer">
        <div>
          <h2>Music Multiverse</h2>
          <p>
            A modular archive curated by human hands. Dedicated to
            <br />
            independent artists and active music explorers.
          </p>
        </div>

        <nav>
          <h3>Company</h3>
          <Link to="/about">About us</Link>
          <a href="#">Press kit</a>
        </nav>

        <nav>
          <h3>Resources</h3>
          <a href="#">Guidelines</a>
          <a href="#">Support</a>
        </nav>
      </footer>
    </div>
  );
}

export default Post;