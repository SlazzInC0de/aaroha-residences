import { Stage } from "@/components/Stage";
import { BookingForm } from "@/components/ui/BookingForm";
import { PROJECT } from "@/lib/data";

const AMENITIES = [
  ["Infinity pool", "A 26 m lap pool on the podium deck, set between the towers."],
  ["Sky gardens", "Planted roofs on both towers with a running loop and quiet seating."],
  ["Clubhouse", "Gym, yoga studio, squash court, library and a residents' kitchen."],
  ["Lakefront walk", "Direct access to the 1.4 km walking trail around Varthur lake."],
  ["Kids' wing", "Indoor play, a creche and a shaded outdoor play lawn."],
  ["EV ready", "A charger point at every car park and two visitor fast chargers."],
];

const SPECS = [
  ["Structure", "RCC frame, seismic zone II compliant"],
  ["Glazing", "Double glazed, low-E, floor to ceiling"],
  ["Flooring", "Engineered oak in bedrooms, Italian marble in living"],
  ["Kitchen", "Quartz counters, provision for chimney and hob"],
  ["Ceiling", "3.1 m clear height in every home"],
  ["Lifts", "3 high-speed lifts per tower, one service lift"],
];

export default function Home() {
  return (
    <main>
      <Stage />

      <section id="about" className="about">
        <div className="about__intro">
          <p className="eyebrow">About the project</p>
          <h2>Homes that face the lake, not the neighbours.</h2>
          <p>
            {PROJECT.fullName} is two 30-level towers on a 4.2 acre site in {PROJECT.location}. Every floor has only four homes, each on a
            corner, so every home gets light from two sides and cross ventilation through the day. The podium between the towers holds the
            clubhouse and an infinity pool, keeping cars and noise below the gardens.
          </p>
        </div>
        <dl className="about__stats">
          <div>
            <dt>Towers</dt>
            <dd>2</dd>
          </div>
          <div>
            <dt>Homes per floor</dt>
            <dd>4</dd>
          </div>
          <div>
            <dt>Open space</dt>
            <dd>72%</dd>
          </div>
          <div>
            <dt>Possession</dt>
            <dd>Dec 2029</dd>
          </div>
        </dl>
        <div className="about__grid">
          <div>
            <h3>Amenities</h3>
            <ul className="about__list">
              {AMENITIES.map(([t, d]) => (
                <li key={t}>
                  <b>{t}</b>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Specifications</h3>
            <table className="spec">
              <tbody>
                {SPECS.map(([k, v]) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="contact" className="contact">
        <div className="contact__info">
          <p className="eyebrow">Contact</p>
          <h2>Walk the site with us.</h2>
          <p>
            The experience centre is open every day from 10 am to 7 pm. Book a slot and an architect from the project team will take you
            through the sample home and the construction site.
          </p>
          <address>
            AAROHA Experience Centre
            <br />
            Varthur Main Road, Whitefield
            <br />
            Bengaluru 560066
          </address>
          <p className="muted small">
            This is a fictional project made for a design assignment. RERA {PROJECT.rera}.
          </p>
        </div>
        <div className="contact__form">
          <BookingForm />
        </div>
      </section>

      <footer className="footer">
        <span>© 2026 AAROHA Residences (concept)</span>
        <span>Built by Suryansh Verma</span>
      </footer>
    </main>
  );
}
