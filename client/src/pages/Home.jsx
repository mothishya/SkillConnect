function Home() {
  return (
    <main className="home">
      <section className="hero">
        <span className="hero-tag">
          Learn Together. Grow Together.
        </span>

        <h1>
          Your Skills.
          <br />
          <span>Your Community.</span>
        </h1>

        <p>
          Connect with students who share their knowledge,
          discover new skills and grow together through
          peer-to-peer learning.
        </p>

        <div className="hero-buttons">
          <a href="/register" className="primary-btn">
            Join SkillConnect
          </a>

          <a href="/login" className="secondary-btn">
            Explore Community
          </a>
        </div>
      </section>

      <section className="features">
        <div className="feature-card">
          <h3>Share Your Skills</h3>
          <p>
            Showcase what you know and help others learn.
          </p>
        </div>

        <div className="feature-card">
          <h3>Discover Peers</h3>
          <p>
            Find students with skills you want to learn.
          </p>
        </div>

        <div className="feature-card">
          <h3>Learn Together</h3>
          <p>
            Build connections and grow through collaboration.
          </p>
        </div>
      </section>
    </main>
  );
}

export default Home;