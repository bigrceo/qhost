import { COPY } from "@/lib/content";

export function Timeline() {
  return (
    <section className="sec" id="road">
      <div className="wrap">
        <div className="sec-head">
          <h2 className="h-l">{COPY.timeline.h}</h2>
          <span className="eyebrow">{COPY.timeline.hint}</span>
        </div>
        <div className="tl">
          {COPY.timeline.events.map((e, i) => (
            <article className={`ev card ${e.k}`} key={i}>
              <i />
              <div className="yr">{e.y}</div>
              <h4>{e.t}</h4>
              <p>{e.p}</p>
              <div className="tag">{e.k}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
