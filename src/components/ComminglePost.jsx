import { useEffect, useState } from "react";
import "../styles/commingle.css";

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

function CommingleFeed() {
    const [posts, setPosts] = useState([]);
    const [username, setUsername] = useState("");
    const [text, setText] = useState("");
    const [spotifyUrl, setSpotifyUrl] = useState("");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        async function loadPosts() {
            try {
                const response = await fetch(
                    `${API_LINK}/api/commingle/posts`,
                    { signal: controller.signal }
                );

                if (!response.ok) {
                    throw new Error("Could not load Commingle posts.");
                }

                const data = await response.json();
                setPosts(data);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setLoadError(error.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadPosts();

        return () => controller.abort();
    }, []);

    async function handleSubmit(event) {
        event.preventDefault();

        setSubmitError("");
        setNotice("");

        if (!text.trim()) {
            setSubmitError("Enter a comment.");
            return;
        }

        if (spotifyUrl.trim() && !getSpotifyEmbedUrl(spotifyUrl.trim())) {
            setSubmitError("Enter a valid Spotify song link or leave it blank.");
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch(
                `${API_LINK}/api/commingle/posts`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: username.trim(),
                        text: text.trim(),
                        spotify_url: spotifyUrl.trim()
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Could not create post.");
            }

            setPosts((current) => [result.post, ...current]);
            setText("");
            setSpotifyUrl("");
            setNotice("Posted!");

            try {
                localStorage.setItem(
                    `commingle-edit-token:${result.post._id}`,
                    result.editToken
                );
            } catch {
                setNotice(
                    "Posted! This browser could not save your edit token."
                );
            }
        } catch (error) {
            setSubmitError(error.message);
        } finally {
            setSubmitting(false);
        }
    }

    useEffect(() => {
        if (!notice) return;

        const timer = setTimeout(() => {
            setNotice("");
        }, 3000);

        return () => clearTimeout(timer);
    }, [notice]);

    return (
        <>
            <form className="create-post" onSubmit={handleSubmit}>
                <div className="post-fields">
                    <label htmlFor="commingle-username">
                        Username (optional)
                    </label>
                    <input
                        className="static-field"
                        id="commingle-username"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        placeholder="Leave blank for anonymous"
                        maxLength={30}
                        disabled={submitting} />

                    <label htmlFor="commingle-text">Your comment</label>
                    <textarea
                        className="static-field"
                        id="commingle-text"
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        placeholder="What are you listening to right now?"
                        rows={4}
                        maxLength={1500}
                        disabled={submitting}
                        required />

                    <label htmlFor="commingle-spotify">
                        Spotify song link (optional)
                    </label>
                    <input
                        className="static-field"
                        id="commingle-spotify"
                        type="url"
                        value={spotifyUrl}
                        onChange={(event) => setSpotifyUrl(event.target.value)}
                        placeholder="https://open.spotify.com/track/..."
                        maxLength={2000}
                        disabled={submitting}/>

                    <div className="post-tools">
                        <button
                            className="post-button"
                            type="submit"
                            disabled={submitting || !text.trim()}>
                            {submitting ? "Posting..." : "Post to Feed"}
                        </button>
                    </div>

                    {submitError && <p role="alert">{submitError}</p>}
                    {notice && <p role="status">{notice}</p>}
                </div>
            </form>

            <div id="feed-posts">
                {loading && <p>Loading posts...</p>}
                {loadError && <p role="alert">{loadError}</p>}

                {!loading && !loadError && posts.length === 0 && (
                    <p>No posts yet. Share your first discovery!</p>
                )}

                {posts.map((post) => {
                    const embedUrl = getSpotifyEmbedUrl(post.spotify_url);

                    return (
                        <article className="commingle-post" key={post._id}>
                            <header>
                                <h3>{post.username || "@anonymous"}</h3>
                                <time dateTime={post.createdAt}>
                                    {new Date(post.createdAt).toLocaleString()}
                                </time>
                            </header>

                            <p className="commingle-post-text">{post.text}</p>

                            {embedUrl && (
                                <iframe
                                    title={`Spotify song shared by ${post.username}`}
                                    src={embedUrl}
                                    width="100%"
                                    height="152"
                                    style={{ border: 0, borderRadius: "12px" }}
                                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                                    allowFullScreen
                                    loading="lazy"/>
                            )}
                        </article>
                    );
                })}
            </div>
        </>
    );
}

export default CommingleFeed;