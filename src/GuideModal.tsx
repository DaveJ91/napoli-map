import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export type GuideKind = "logistics" | "shows";

function Logistics() {
  return (
    <div className="guide-body" data-guide-body="logistics">
      <section className="guide-card">
        <h3>Capodichino Airport (NAP) to the city centre</h3>
        <p className="guide-sub">Arriving Fri 15 Jan 19:15, departing Mon 18 Jan 22:15</p>
        <h4>ANM Alibus shuttle</h4>
        <ul>
          <li><strong>€5.00</strong> single. Runs every 20 to 30 min, about 06:30 to 23:40.</li>
          <li>Stops: Airport, then Piazza Garibaldi (Central Station, ~15 min), then Porta di Massa, then Molo Beverello port (~35 min).</li>
          <li>Tip: buy the <strong>Ticket Unico Alibus</strong> (€5, same price). It is also valid 90 min on city Metro and buses. Standard €1.50 city tickets are not valid on Alibus.</li>
        </ul>
        <h4>Official fixed-fare taxi (tariffa predeterminata)</h4>
        <ul>
          <li>24/7, per car, including night, holiday, airport and luggage surcharges.</li>
          <li><strong>€21</strong> to Central Station or the Historic Centre.</li>
          <li><strong>€24</strong> to Molo Beverello, Teatro San Carlo or MANN.</li>
          <li><strong>€28.50</strong> to Lungomare, Via Partenope or Mergellina.</li>
          <li>Crucial: ask for <em>tariffa predeterminata</em> before departure. The driver sets the meter to F0.00 and gives a receipt.</li>
        </ul>
      </section>

      <section className="guide-card">
        <h3>Pompeii and Mount Vesuvius (Circumvesuviana EAV train)</h3>
        <ul>
          <li>Board the Circumvesuviana Naples to Sorrento line at <strong>Napoli Porta Nolana</strong> or <strong>Napoli Piazza Garibaldi (level -1)</strong>. Every 30 min, 05:33 to 22:03. Last train back from Pompei Scavi 22:35.</li>
          <li>The Campania Express tourist train was suspended from Oct 2026, so take the regular Circumvesuviana.</li>
          <li><strong>Pompeii (Mon 18 Jan):</strong> get off at Pompei Scavi - Villa dei Misteri (~36 min, <strong>€3.30</strong> EAV single; validate at the turnstile before boarding). The entrance is steps from the station. Bring photo ID for online tickets.</li>
          <li><strong>Mount Vesuvius (Sat 16 Jan):</strong> get off at Ercolano Scavi (~15 min) or Pompei Scavi, then take <strong>EAV Bus 808</strong> (€2.80) or the Vesuvio Link shuttle up to the crater. A pre-booked online crater ticket is required.</li>
          <li>Buy an <strong>extra-urban EAV ticket</strong> for Ercolano Scavi or Pompei Scavi. ANM city tickets (including the €1.50 and €1.90 tickets) are not valid on the Circumvesuviana.</li>
        </ul>
      </section>

      <section className="guide-card">
        <h3>City Metro, funiculars and the Procida ferry</h3>
        <ul>
          <li><strong>Metro Line 1</strong> (Toledo and Università art stations): <strong>€1.50</strong> single ANM ticket, or <strong>€1.90</strong> for a 90-minute ticket. Tap a contactless card or Apple Pay directly at the turnstiles.</li>
          <li><strong>Funicolare Centrale, Chiaia and Montesanto</strong> (up to Vomero and Castel Sant'Elmo): <strong>€1.30</strong> single.</li>
          <li><strong>Procida hydrofoil (Sunny Sunday Detour):</strong> from Molo Beverello (Caremar / SNAV), Caremar winter sailings 08:55 out and 14:55 back, €17.40 Caremar fare each way plus €3.50 landing tax, 30 to 40 min crossing. Check the weather and sea state in winter. Sunday is either the Procida detour or the 12:30 lunch at Concettina.</li>
        </ul>
      </section>

      <section className="guide-card">
        <h3>Cool, good-value stays (15 to 18 Jan 2027)</h3>
        <p className="guide-sub">Estimates for 2 adults, 3 nights</p>
        <ul className="stay-list">
          <li><strong>MB95 Mezzocannone</strong> <span>Centro Storico, 4.6/5</span><em>from about €72/night</em><small>Steps from Spaccanapoli and pizza alley.</small></li>
          <li><strong>Domus Schilizzi</strong> <span>Piazza Municipio / Port, 4.5/5</span><em>from about €84/night</em><small>Easy walk to Molo Beverello and Teatro San Carlo.</small></li>
          <li><strong>Rettifilo 311</strong> <span>Corso Umberto, 4.6/5</span><em>from about €110/night</em><small>Super handy for Alibus and Circumvesuviana trains.</small></li>
          <li><strong>B&amp;B Skyhouse Chiaia</strong> <span>Chiaia, 4.6/5</span><em>from about €118/night</em><small>Calmer seafront neighbourhood near Lungomare and 50 Kalò.</small></li>
          <li><strong>Hotel Piazza Bellini</strong> <span>Centro Storico, 4.5/5</span><em>from about €158/night</em><small>Iconic 16th-century palazzo courtyard boutique.</small></li>
        </ul>
        <p className="guide-note">Naples city tax is typically payable at the property on top of room rates.</p>
      </section>
    </div>
  );
}

function Shows() {
  return (
    <div className="guide-body" data-guide-body="shows">
      <section className="guide-card guide-hero" data-featured-event>
        <span className="guide-kicker">Featured · Sun 17 Jan 2027</span>
        <h3>World Pizza Day and the Feast of Sant'Antonio Abate</h3>
        <p className="guide-sub"><em>'O Cippo di Sant'Antuono</em> · Citywide, Borgo Sant'Antonio Abate and Rione Sanità</p>
        <ul>
          <li>Naples' official <em>Giornata del Pizzaiuolo</em>, celebrating the patron saint of fire and pizza makers and the UNESCO art of the Neapolitan pizzaiuolo.</li>
          <li>Traditional neighbourhood bonfires (<em>focarazzi</em> / <em>cippi</em>) in Borgo Sant'Antonio Abate and Rione Sanità.</li>
          <li>The noon blessing of Pulcinella masks at Chiesa di Sant'Antonio Abate, Via Foria 302.</li>
          <li>The AVPN Sant'Antuono Awards, and celebratory pizzas across the city.</li>
          <li className="guide-tie">Ties straight into your 12:30 World Pizza Day lunch at Concettina ai Tre Santi in Rione Sanità.</li>
        </ul>
      </section>

      <section className="guide-card">
        <span className="guide-kicker">Sat 16 Jan 2027 · 20:45 CET</span>
        <h3>SSC Napoli vs Fiorentina (Serie A Matchday 20)</h3>
        <p>Stadio Diego Armando Maradona (Fuorigrotta). Huge matchday energy across the city, and Mergellina (50 Kalò dinner at 19:00) is right next door to the stadium.</p>
      </section>

      <section className="guide-card">
        <span className="guide-kicker">Sun 17 Jan 2027 · 17:00 CET · Opening Night</span>
        <h3>Madama Butterfly (Puccini opera)</h3>
        <p><strong>Teatro di San Carlo</strong>, right beside Piazza del Plebiscito. Directed by Ferzan Özpetek, conducted by Francesco Ivan Ciampa, 180 min. Tickets from €20 on Vivaticket.</p>
        <a className="guide-link" href="https://teatrosancarlo.vivaticket.it/" target="_blank" rel="noreferrer">
          teatrosancarlo.vivaticket.it
        </a>
      </section>

      <section className="guide-card">
        <span className="guide-kicker">Fri 15 to Mon 18 Jan</span>
        <h3>Weekend museum and cultural picks</h3>
        <ul>
          <li><strong>MANN (National Archaeological Museum)</strong>: a great pairing with Pompeii. Closed Tuesdays, so open all weekend.</li>
          <li><strong>Museo e Real Bosco di Capodimonte</strong>: closed Wednesdays, so open all weekend.</li>
        </ul>
      </section>
    </div>
  );
}

export default function GuideModal({ kind, isGuest = false, onClose }: { kind: GuideKind; isGuest?: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const title = kind === "logistics" ? "Logistics" : "Shows & Festivals";
  return (
    <div className="modal-scrim" onClick={onClose}>
      <section
        className="sheet-modal guide-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-guide={kind}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-modal-head">
          <div>
            <h2>{title}</h2>
            <p>{kind === "logistics" ? "Airport, trains, buses, getting around and stays" : isGuest ? "Naples 3D Map & Guide" : "David & Ale · Fri 15 to Mon 18 Jan 2027"}</p>
          </div>
          <button ref={closeRef} type="button" className="card-close in-flow" aria-label={"Close " + title} onClick={onClose}>
            <X size={17} strokeWidth={2} />
          </button>
        </div>
        {kind === "logistics" ? <Logistics /> : <Shows />}
      </section>
    </div>
  );
}
