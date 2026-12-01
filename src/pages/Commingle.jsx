import ComminglePost from "../components/ComminglePost";
import "../styles/commingle.css";

const API_LINK = "https://musicmultiversebackend.onrender.com";

function Commingle() {
  return (
    <div className="page-commingle">
      <main>
        <section className="page-intro">
          <h1>Commingle Feed</h1>
          <p>
            The continuous stream of community discoveries, reactions, and
            sonic discourse.
          </p>
        </section>

        <section className="commingle-layout">
          <div className="feed-column">
            <div id="feed-posts">
              <ComminglePost />
            </div>
          </div>

          <aside className="sidebar">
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
              </ul>
            </section>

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
          </aside>
        </section>
      </main>
    </div>
  );
}

export default Commingle;