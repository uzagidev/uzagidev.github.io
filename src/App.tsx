import { useEffect, useLayoutEffect, useState, type CSSProperties } from "react";
import "./App.css";
import Logo from "./Logo";
import Panel from "./Panel";
import Phrases from "./Phrases";
import RouteMap from "./RouteMap";
import Scene from "./Scene";
import ContactForm from "./ContactForm";
import { siteName } from "./content";
import { openAtHash } from "./openAtHash";
import { techIcons } from "./techIcons";
import { focusTool } from "./toolFocus";
import { useLanguage } from "./useLanguage";

const links = [
  { id: "about", key: "about" },
  { id: "projects", key: "projects" },
  { id: "tools", key: "tools" },
  { id: "contact", key: "contact" },
] as const;

function useCurrentSection() {
  const [current, setCurrent] = useState("");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) setCurrent(e.target.id);
          else setCurrent((id) => (id === e.target.id ? "" : id));
        }),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    document.querySelectorAll("section[id]").forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);
  return current;
}

function App() {
  const current = useCurrentSection();
  const { t, toggle } = useLanguage();
  useLayoutEffect(openAtHash, []);
  return (
    <>
      <Scene t={t.webgl} />
      <header className="bar">
        <a href="#top" className="logo" aria-label={t.home}>
          <Logo />
        </a>
        <nav aria-label={t.sections}>
          {links.map((l) => (
            <a key={l.id} href={`#${l.id}`} aria-current={current === l.id ? "location" : undefined}>
              {t.nav[l.key]}
            </a>
          ))}
          <button type="button" className="lang" onClick={toggle} aria-label={t.switchTo.label}>
            <span>{t.switchTo.short}</span>
          </button>
        </nav>
      </header>
      <RouteMap names={t.stops} />

      <main>
        <section id="top" className="hero" data-station>
          <h1>{siteName}</h1>
          <p>
            <Phrases>{t.intro}</Phrases>
          </p>
        </section>

        <section id="about" className="stop right" data-station>
          <div className="copy">
            <h2>
              <Phrases>{t.about.title}</Phrases>
            </h2>
            {t.about.paragraphs.map((p) => (
              <p key={p}>
                <Phrases>{p}</Phrases>
              </p>
            ))}
          </div>
        </section>

        <section id="projects" className="stop left deck projects" data-station>
          <div className="copy">
            <h2>{t.nav.projects}</h2>
            {t.projects.map((p, i) => (
              <article key={i} data-project style={{ "--tone": p.color } as CSSProperties}>
                <Panel lamps={t.projects.length} lit={i}>
                  <div className="card">
                    <h3>{p.name}</h3>
                    {p.subtitle && (
                      <p className="subtitle">
                        <Phrases>{p.subtitle}</Phrases>
                      </p>
                    )}
                    <p>
                      <Phrases>{p.description}</Phrases>
                    </p>
                    {p.tech.length > 0 && (
                      <ul className="tech" aria-label={t.techLabel}>
                        {p.tech.map((name) => (
                          <li key={name}>{name}</li>
                        ))}
                      </ul>
                    )}
                    {p.url && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${t.visit}: ${p.name} (${t.newTab})`}
                      >
                        {t.visit}
                        <svg viewBox="0 0 12 12" aria-hidden="true">
                          <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
                        </svg>
                      </a>
                    )}
                  </div>
                </Panel>
              </article>
            ))}
          </div>
        </section>

        <section id="tools" className="stop right deck tools" data-station>
          <div className="copy">
            <h2>
              <Phrases>{t.tools.title}</Phrases>
            </h2>
            {t.tools.groups.map((g, i) => (
              <article key={g.name} data-tools>
                <Panel lamps={t.tools.groups.length} lit={i}>
                  <div className="card">
                    <h3>{g.name}</h3>
                    <ul className="tech kit">
                      {g.items.map(({ name, icon }, k) => (
                        <li key={name} onPointerEnter={() => focusTool(i, k)} onPointerLeave={() => focusTool(-1, -1)}>
                          <svg viewBox="0 0 24 24" fill={techIcons[icon].color} aria-hidden="true">
                            <path d={techIcons[icon].path} />
                          </svg>
                          {name}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Panel>
              </article>
            ))}
          </div>
        </section>

        <section id="contact" className="stop landing" data-station>
          <div className="copy">
            <h2>
              <Phrases>{t.contact.title}</Phrases>
            </h2>
            <ContactForm t={t.contact} />
          </div>
        </section>
      </main>
    </>
  );
}

export default App;
