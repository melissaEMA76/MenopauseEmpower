import { Link, Navigate, useParams } from 'react-router-dom';
import { articles } from '../content/articles.js';

export default function Article() {
  const { slug } = useParams();
  const article = articles.find((a) => a.slug === slug);
  if (!article) return <Navigate to="/learn" replace />;

  return (
    <article className="article">
      <Link to="/learn" className="link-quiet">← All guides</Link>
      <h1>{article.title}</h1>
      <p className="lede">{article.summary}</p>
      {article.body.map((block, i) => {
        if (block.h) return <h2 key={i}>{block.h}</h2>;
        if (block.list) return <ul key={i}>{block.list.map((item) => <li key={item}>{item}</li>)}</ul>;
        return <p key={i}>{block.p}</p>;
      })}
      <div className="card cta-card">
        <p>Want to talk this through with a clinician?</p>
        <Link to="/clinic" className="btn btn-primary">See clinic services</Link>
      </div>
      <p className="fine">General information only, not a substitute for advice from your own doctor or nurse.</p>
    </article>
  );
}
