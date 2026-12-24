import { useEffect, useState } from "react";
import "./App.css";
import Scene from "./Scene";
import { about, contact, profile, projects, tools } from "./content";

const links = [
  { id: "gioi-thieu", label: "Giới thiệu" },
  { id: "du-an", label: "Dự án" },
  { id: "do-nghe", label: "Đồ nghề" },
  { id: "lien-he", label: "Liên hệ" },
];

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
  return (
    <>
      <Scene />
      <header className="bar">
        <a href="#top" className="logo" aria-label="Về đầu trang">
          <img src="/images/logo-code.svg" alt="" width="30" height="30" />
        </a>
        <nav aria-label="Các mục">
          {links.map((l) => (
            <a key={l.id} href={`#${l.id}`} aria-current={current === l.id ? "location" : undefined}>
              {l.label}
            </a>
          ))}
        </nav>
      </header>

      <main>
        <section id="top" className="hero" data-station>
          <h1>{profile.name}</h1>
          <p>{profile.intro}</p>
        </section>

        <section id="gioi-thieu" className="stop right" data-station>
          <div className="copy">
            <h2>{about.title}</h2>
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>

        <section id="du-an" className="stop left projects" data-station>
          <div className="copy">
            <h2>Dự án</h2>
            {projects.map((p) => (
              <article key={p.url} data-project>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                <ul className="tech" aria-label="Công nghệ">
                  {p.tech.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <a href={p.url} target="_blank" rel="noreferrer" aria-label={`Xem mã nguồn ${p.name} trên GitHub`}>
                  Xem mã nguồn
                </a>
              </article>
            ))}
          </div>
        </section>

        <section id="do-nghe" className="stop right tools" data-station>
          <div className="copy">
            <h2>{tools.title}</h2>
            <dl>
              {tools.groups.map((g) => (
                <div key={g.name}>
                  <dt>{g.name}</dt>
                  <dd>{g.items.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="lien-he" className="stop landing" data-station>
          <div className="copy">
            <h2>{contact.title}</h2>
            <p>{contact.text}</p>
            <div className="actions">
              <a className="button" href={profile.github} target="_blank" rel="noreferrer">
                Mở GitHub của mình
              </a>
              {profile.email && (
                <a className="button quiet" href={`mailto:${profile.email}`}>
                  Gửi email
                </a>
              )}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

export default App;
