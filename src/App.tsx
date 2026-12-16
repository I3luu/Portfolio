import { useEffect, useState, type PointerEvent } from 'react';
import { TopographicFlow } from './components/drops/topographic-flow';
import { RefractedText } from './components/drops/refracted-text';
import { ChromaticButton } from './components/drops/chromatic-button';
import { FanGallery } from './components/drops/fan-gallery';
import { Climb } from './components/climb';
import { FontPicker, fonts, type FontKey } from './components/font-picker';
import { about, profile, projects } from './content';

const nav = [
  { href: '#work', label: 'Work' },
  { href: '#about', label: 'About' },
  { href: '#experience', label: 'Experience' },
];
/* one fixed color, so the white label stays readable the whole time */
const glow = { color: '#d8290f', fixedColor: true, intensity: 1.05, style: { height: 58, padding: '0 28px', font: "600 18px 'Red Hat Text', sans-serif" } };
const wrap = 'mx-auto w-full max-w-[1240px] px-5';

function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-ink/85 backdrop-blur-md">
      <div className={`${wrap} flex h-16 items-center gap-4 text-[15px] font-medium sm:gap-8 sm:text-base`}>
        <a href="#top" className="head mr-auto text-lg whitespace-nowrap sm:text-xl">
          <span className="sm:hidden" aria-hidden="true">BR</span>
          <span className="max-sm:sr-only">{profile.name}</span>
        </a>
        {nav.map((n) => (
          <a key={n.href} href={n.href} className="py-3 hover:text-trail">{n.label}</a>
        ))}
        <a href="#contact" className="py-3 sm:rounded-lg sm:bg-paper sm:px-4 sm:py-2 sm:font-semibold sm:text-ink sm:hover:bg-trail">Contact</a>
      </div>
    </header>
  );
}

function Hero({ font }: { font: FontKey }) {
  const f = fonts[font];
  return (
    <section id="top">
      <TopographicFlow preset="survey" height="100svh" className="w-full" lineColor="#dfe4da" accentColor="#ff6b3d" opacity={1} scale={330} lineWidth={1.25}>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_32%_52%,#080909_30%,#08090900_100%)]" />
        <div className={`relative flex min-h-[100svh] flex-col justify-center pt-16 pb-16 ${wrap}`}>
          <h1 aria-label={profile.name} className="-ml-1 flex w-full flex-col">
            {profile.name.split(' ').map((word) => (
              <RefractedText
                key={word + font}
                text={font === 'wide' ? word.toUpperCase() : word}
                stagger={0.4}
                fontSize={font === 'wide' ? 'clamp(2.5rem, 9.6vw, 8.4rem)' : 'clamp(4rem, 13.5vw, 11.5rem)'}
                {...(f.family ? { fontFamily: f.family, fontWeight: f.weight } : {})}
              />
            ))}
          </h1>
          <p className="mt-8 max-w-xl text-xl text-paper sm:text-[1.4rem] sm:leading-normal">
            Army veteran turned software engineer in St. Louis. I build full-stack web apps and keep databases running.
          </p>
          <div className="pointer-events-auto mt-10 flex flex-wrap items-center gap-x-8 gap-y-5 text-lg font-medium">
            <ChromaticButton {...glow} onClick={() => document.getElementById('work')?.scrollIntoView()}>View my work</ChromaticButton>
            <a href={profile.resumeUrl} target="_blank" rel="noreferrer" className="lnk py-2">Résumé</a>
            <a href="#contact" className="lnk py-2">Get in touch</a>
          </div>
        </div>
      </TopographicFlow>
    </section>
  );
}

const tilt = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse') return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 9}deg`);
  e.currentTarget.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 7}deg`);
};

function Work() {
  const [first, ...rest] = projects;
  return (
    <section id="work" className="scroll-mt-16 pt-24 pb-24">
      <div className={wrap}>
        <h2 className="head text-[clamp(2.4rem,5.4vw,4.6rem)]">Things I've built</h2>
      </div>
      <div className="mt-4 mb-10 overflow-hidden">
        <FanGallery items={projects.map((p) => ({ src: p.image, alt: p.title, href: p.href }))} entrance="deal" cardWidth={340} aspectRatio={1.6} tilt={10} ariaLabel="Project gallery" />
      </div>
      <div className={wrap}>
        <article onPointerMove={tilt} className="booch grid items-center gap-8 overflow-hidden rounded-3xl bg-[#ff7a4d] p-6 text-[#3d0a1e] sm:p-10 min-[900px]:grid-cols-[1fr_1.5fr] min-[900px]:gap-12">
          <div>
            <h3 className="head text-[clamp(2.3rem,4.6vw,4rem)]">{first.title}</h3>
            <p className="mt-5 text-lg">{first.description}</p>
            <p className="mt-4 font-semibold">{first.tags.join(', ')}</p>
            <a href={first.href} target="_blank" rel="noreferrer" className="mt-7 inline-block rounded-lg bg-[#3d0a1e] px-6 py-3.5 font-semibold text-white hover:bg-black">Crack one open</a>
          </div>
          <img src={first.image} alt="The Big Dog Booch site, with a 3D peach kombucha can in the middle" className="w-full rounded-xl shadow-[0_24px_50px_-12px_#5a140099]" />
        </article>
        <ul className="mt-16 grid gap-x-10 gap-y-14 sm:grid-cols-2">
          {rest.map((p) => (
            <li key={p.title}>
              <a href={p.href ?? '#'} target="_blank" rel="noreferrer" className="row block">
                <span className="block overflow-hidden rounded-xl"><img src={p.image} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover object-top" /></span>
                <h3 className="head mt-5 text-[clamp(1.6rem,2.6vw,2.1rem)]">{p.title}</h3>
                <p className="mt-2 text-muted">{p.description}</p>
                <p className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1"><span>{p.tags.join(', ')}</span><span className="lnk font-semibold">See the code</span></p>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="scroll-mt-16 bg-paper py-24 text-ink">
      <div className={wrap}>
        <h2 className="head text-[clamp(2.4rem,5.4vw,4.6rem)]">Hi, I'm Brandon</h2>
        <div className="mt-10 grid gap-12 min-[900px]:grid-cols-[1.5fr_1fr] min-[900px]:gap-20">
          <div className="space-y-6 text-xl leading-relaxed">
            {about.paragraphs.map((p) => <p key={p}>{p.replace("Hi, I'm Brandon. ", '')}</p>)}
          </div>
          <div>
            <h3 className="head text-2xl">What I use</h3>
            <p className="mt-3 text-lg">{about.skills.join(', ')}</p>
            <h3 className="head mt-9 text-2xl">School</h3>
            <ul className="mt-3 space-y-3">
              {about.education.map((e) => (
                <li key={e.school}><p className="text-lg font-semibold">{e.degree}</p><p>{e.school}, {e.year}</p></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="scroll-mt-16">
      <TopographicFlow preset="survey" height="92svh" lineStyle="dashed" className="w-full" lineColor="#dfe4da" accentColor="#ff6b3d" opacity={1} scale={330} lineWidth={1.25}>
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(#080909,#08090900_30%),radial-gradient(ellipse_75%_55%_at_32%_52%,#080909_30%,#08090900_100%)]" />
        <div className={`relative flex min-h-[92svh] flex-col justify-center py-24 ${wrap}`}>
          <h2 className="head max-w-4xl text-[clamp(2.5rem,6.4vw,5.6rem)]">Looking for a developer who learns fast? Let's talk.</h2>
          <a href={`mailto:${profile.email}`} className="lnk pointer-events-auto mt-9 self-start text-[clamp(1.15rem,2.6vw,1.8rem)] font-medium">{profile.email}</a>
          <div className="pointer-events-auto mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 text-lg font-medium">
            <ChromaticButton {...glow} entrance="none" onClick={() => (window.location.href = `mailto:${profile.email}`)}>Say hello</ChromaticButton>
            {profile.socials.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="lnk py-2">{s.label}</a>)}
          </div>
        </div>
      </TopographicFlow>
    </section>
  );
}

export default function App() {
  const [font, setFont] = useState<FontKey>('sans');
  useEffect(() => { document.documentElement.dataset.font = font; }, [font]);
  return (
    <>
      <Header />
      <main>
        <Hero font={font} />
        <Work />
        <About />
        <Climb />
        <Contact />
      </main>
      <footer className={`${wrap} pt-8 pb-24 text-muted`}>© {new Date().getFullYear()} {profile.name}, St. Louis, MO</footer>
      <FontPicker value={font} onChange={setFont} />
    </>
  );
}
