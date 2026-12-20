import { Link } from 'react-router-dom';
import { articles } from '../content/articles.js';

export default function Learn() {
  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Learn</h1>
          <p className="muted">Clear, practical guides to help you understand what is happening and what helps.</p>
        </div>
      </div>
      <div className="article-list">
        {articles.map((a) => (
          <Link key={a.slug} to={`/learn/${a.slug}`} className="card article-link">
            <h2>{a.title}</h2>
            <p className="muted">{a.summary}</p>
            <span className="small muted">{a.minutes} min read</span>
          </Link>
        ))}
      </div>
      <p className="fine">General information only. Always talk to your own clinician about your situation.</p>
    </section>
  );
}
