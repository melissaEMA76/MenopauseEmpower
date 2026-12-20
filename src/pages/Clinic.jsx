import { config, services } from '../config.js';

export default function Clinic() {
  const hasLink = !!config.bookingUrl;
  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Clinic services</h1>
          <p className="muted">Nurse-led menopause care. See current prices and book on our website.</p>
        </div>
        {hasLink && (
          <a className="btn btn-primary" href={config.bookingUrl} target="_blank" rel="noopener noreferrer">
            Book an appointment
          </a>
        )}
      </div>
      <div className="service-list">
        {services.map((s) => (
          <div key={s.name} className="card">
            <h2 className="card-title">{s.name}</h2>
            <p className="muted">{s.description}</p>
          </div>
        ))}
      </div>
      {!hasLink && <p className="fine">Booking link coming soon.</p>}
      <p className="fine">Tip: print your Trends page and bring it to your appointment.</p>
    </section>
  );
}
