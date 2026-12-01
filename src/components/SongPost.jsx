import { Link } from "react-router-dom";
import "../styles/songpost.css";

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

function SongPost({ song, apiLink, layout = "default" }) {
    if (!song) return null;

    const spotifyEmbedUrl = getSpotifyEmbedUrl(song.spotify_url);

    const imageUrl = song.song_picture
        ? new URL(song.song_picture, `${apiLink}/`).href
        : null;

    return (
        <article className={`song-post song-post--${layout}`}>
            {layout === "browse" ? (
                spotifyEmbedUrl && (
                    <div className="song-post-media">
                        <iframe
                            title={`Listen to ${song.song_name} on Spotify`}
                            src={spotifyEmbedUrl}
                            width="100%"
                            height="152"
                            style={{ border: 0, borderRadius: "12px" }}
                            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                            allowFullScreen
                            loading="lazy"/>
                    </div>
                )
            ) : (
                layout !== "post" &&
                imageUrl && (
                    <Link
                        className="song-post-media"
                        to={`/posts/${song._id}`}>
                        <img
                            src={imageUrl}
                            alt={`${song.song_name} artwork`}
                        />
                    </Link>
                )
            )}

            <div className="song-info">
                <h2>
                    <Link to={`/posts/${song._id}`}>
                        {song.song_name}
                    </Link>
                </h2>

                {song.song_artist && <p>by {song.song_artist}</p>}

                {song.song_genre && (
                    <span className="song-genre">
                        {song.song_genre}
                    </span>
                )}

                <p>{song.song_description || song.post?.text}</p>

                <p>
                    Shared by {song.post?.username || "@anonymous"}
                </p>
            </div>
        </article>
    );
}

export default SongPost;