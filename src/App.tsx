import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowUp, ArrowUpRight, LayoutGrid, List, Mail, X,
} from "lucide-react";
import { contact, copy, projects, type Language } from "./portfolio";
import { ThemeButton } from "./ThemeButton";

type Labels = typeof copy[Language];

function Intro({ labels }: { labels: Labels }) {
  return (
    <section className="intro" aria-labelledby="hello">
      <div>
        <h1 id="hello" lang="en">
          Hi, I’m <span className="name">Seven<svg viewBox="0 0 240 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 14C58 2 177-5 236 10C242 12 239 16 235 16C158 8 80 10 6 20C0 21-2 16 3 14Z" />
          </svg></span>.
        </h1>
        <p className="summary">{labels.intro}</p>
        <div className="links">
          <a className="text-link" href="#work">
            <LayoutGrid size={20} aria-hidden="true" />
            {labels.explore} <ArrowDown className="down" aria-hidden="true" />
          </a>
          <a className="text-link" href={`mailto:${contact.email}`}>
            <Mail size={21} strokeWidth={1.9} aria-hidden="true" />
            {labels.email} <ArrowUpRight className="out" aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="studio" aria-hidden="true">
        <img src="/illustrations/studio.webp" width="1774" height="887" alt="" fetchPriority="high" />
        <img src="/illustrations/studio.webp" width="1774" height="887" alt="" />
      </div>
    </section>
  );
}

function Work({ lang }: { lang: Language }) {
  const labels = copy[lang];
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  return (
    <section id="work" aria-labelledby="selected">
      <div className="work-heading">
        <h2 id="selected">{labels.selected}<sup>({String(projects.length).padStart(2, "0")})</sup></h2>
        <div className="switcher" role="group" aria-label={labels.view}>
          {(["grid", "list"] as const).map(view => {
            const Icon = view === "grid" ? LayoutGrid : List;
            return (
              <button type="button" key={view} onClick={() => setLayout(view)}
                aria-label={labels[view]} title={labels[view]} aria-pressed={view === layout}>
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>
      <ul className={`projects ${layout}`}>
        {projects.map(project => (
          <li key={project.slug}>
            <a className="project" href={`https://lidongsevenlee.com/${project.slug}/`}
              target="_blank" rel="noopener noreferrer">
              <div className="cover">
                <img src={`/illustrations/${project.slug}.webp`} width="1672" height="941" alt="" />
              </div>
              <div className="caption">
                <div className="project-title">
                  <h3 lang="en">{project.name}</h3>
                  <span className="platform">{project.platform}</span>
                </div>
                <p>{project[lang]}</p>
              </div>
              <ArrowUpRight className="project-arrow" aria-hidden="true" size={23} />
              <span className="sr-only">{labels.newTab}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

type LanguageProps = { lang: Language; toggleLanguage: () => void };

function LanguageButton({ lang, toggleLanguage }: LanguageProps) {
  const label = copy[lang].language;
  return (
    <button type="button" className="icon-button language" aria-label={label}
      title={label} onClick={toggleLanguage}>
      {lang === "zh" ? "EN" : "中"}
    </button>
  );
}

function About({ labels }: { labels: Labels }) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className="nav-item" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        {labels.about}
      </button>
      <dialog ref={dialog} aria-labelledby="about-heading"
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className="bio">
          <div className="bio-heading">
            <h2 id="about-heading"><img src="/sun.svg" width="38" height="38" alt="" />{labels.aboutTitle}</h2>
            <button type="button" className="icon-button" aria-label={labels.close}
              onClick={() => dialog.current?.close()}><X size={21} /></button>
          </div>
          <p className="declaration">
            <strong>{labels.declaration}</strong>
            {labels.motto}
          </p>
        </div>
      </dialog>
    </>
  );
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try { return localStorage.getItem("language") === "en" ? "en" : "zh"; }
    catch { return "zh"; }
  });
  const labels = copy[lang];

  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    document.title = labels.title;
  }, [labels, lang]);

  function toggleLanguage() {
    const next = lang === "zh" ? "en" : "zh";
    setLang(next);
    try {
      localStorage.setItem("language", next);
    } catch { /* Browser storage is optional. */ }
  }

  return (
    <div id="top" className="page">
      <header>
        <a href="#top" className="brand" aria-label={`Seven · ${labels.home}`}>
          <img src="/sun.svg" width="40" height="40" alt="" />
          Seven
        </a>
        <nav aria-label={labels.nav}>
          <a className="nav-item" href="#work" aria-current="page">{labels.work}</a>
          <About labels={labels} />
          <div className="preferences">
            <LanguageButton lang={lang} toggleLanguage={toggleLanguage} />
            <ThemeButton labels={labels} />
          </div>
        </nav>
      </header>
      <main>
        <Intro labels={labels} />
        <Work lang={lang} />
      </main>
      <footer>
        <span>© {new Date().getFullYear()} Seven</span>
        <a className="text-link" href="#top">{labels.top}<ArrowUp size={17} aria-hidden="true" /></a>
      </footer>
    </div>
  );
}
