import { toast, store, format } from './util';
import { initTerminal } from './terminal';

const root = document.documentElement;
const S = JSON.parse(document.getElementById('client-strings')?.textContent ?? '{}') as Record<string, string>;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Theme ---------- */
const themeBtn = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
function syncThemeButton() {
  if (!themeBtn) return;
  const dark = root.dataset.theme === 'dark';
  const label = dark ? themeBtn.dataset.labelLight! : themeBtn.dataset.labelDark!;
  themeBtn.setAttribute('aria-label', label);
  themeBtn.title = label;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#030b1f' : '#f5f8ff');
}
export function setTheme(theme: 'dark' | 'light') {
  const apply = () => {
    root.dataset.theme = theme;
    store.set('theme', theme);
    syncThemeButton();
  };
  // Circular reveal from the toggle where supported and motion is allowed
  if (document.startViewTransition && !reducedMotion.matches && themeBtn) {
    const r = themeBtn.getBoundingClientRect();
    root.style.setProperty('--vt-x', `${r.left + r.width / 2}px`);
    root.style.setProperty('--vt-y', `${r.top + r.height / 2}px`);
    root.classList.add('theme-vt');
    document.startViewTransition(apply).finished.finally(() => root.classList.remove('theme-vt'));
  } else apply();
}
themeBtn?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
syncThemeButton();

/* ---------- Motion mode ---------- */
const motionBtn = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
let scenic: { start(): void; stop(): void; burst(): void; snow(on: boolean): void } | null = null;

async function applyMotion() {
  const on = root.dataset.motion === 'scenic' && !reducedMotion.matches;
  motionBtn?.setAttribute('aria-pressed', String(on));
  if (on) {
    scenic ??= (await import('./scenic')).createScenic();
    scenic.start();
  } else scenic?.stop();
}
export function setMotion(mode: 'scenic' | 'balanced', announce = true) {
  if (mode === 'scenic' && reducedMotion.matches) {
    toast(S.motionReduced);
    return;
  }
  root.dataset.motion = mode;
  store.set('motion', mode);
  applyMotion();
  if (announce) toast(mode === 'scenic' ? S.motionOn : S.motionOff);
}
motionBtn?.addEventListener('click', () => setMotion(root.dataset.motion === 'scenic' ? 'balanced' : 'scenic'));
reducedMotion.addEventListener('change', applyMotion);
applyMotion();

/* ---------- Header state, active section ---------- */
const header = document.querySelector<HTMLElement>('[data-header]');
const onScroll = () => header?.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.main-nav a[href*="#"]')];
const sections = navLinks
  .map((a) => document.getElementById(a.hash.slice(1)))
  .filter((el): el is HTMLElement => !!el);
if (sections.length) {
  const spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        navLinks.forEach((a) => a.classList.toggle('active', a.hash === `#${e.target.id}`));
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((s) => spy.observe(s));
}

/* ---------- Menus ---------- */
document.querySelectorAll<HTMLElement>('[data-close-menu]').forEach((a) =>
  a.addEventListener('click', () => document.getElementById('mobile-nav')?.hidePopover?.()),
);
document.querySelectorAll<HTMLAnchorElement>('[data-set-lang]').forEach((a) =>
  a.addEventListener('click', () => {
    store.set('lang', a.dataset.setLang!);
    a.href = a.pathname + location.hash;
  }),
);

/* ---------- Reveal on scroll ---------- */
const revealIO = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        revealIO.unobserve(e.target);
      }
    }
  },
  { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
);
document.querySelectorAll('[data-reveal]').forEach((el) => revealIO.observe(el));

/* ---------- Card glow + tilt ---------- */
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((card) => {
  card.addEventListener('pointermove', (ev) => {
    if (!finePointer.matches) return;
    const r = card.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width;
    const y = (ev.clientY - r.top) / r.height;
    card.style.setProperty('--mx', `${x * 100}%`);
    card.style.setProperty('--my', `${y * 100}%`);
    if (!reducedMotion.matches) {
      const strength = root.dataset.motion === 'scenic' ? 7 : 3.5;
      card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * strength}deg) rotateY(${(x - 0.5) * strength}deg) translateY(-3px)`;
    }
  });
  card.addEventListener('pointerleave', () => (card.style.transform = ''));
});

/* ---------- Copy buttons ---------- */
document.addEventListener('click', async (ev) => {
  const btn = (ev.target as HTMLElement).closest<HTMLElement>('[data-copy]');
  if (!btn) return;
  try {
    await navigator.clipboard.writeText(btn.dataset.copy!);
    toast(S.copied);
  } catch { /* clipboard blocked: nothing to do */ }
});

/* ---------- Game filters ---------- */
const filters = document.querySelector<HTMLElement>('[data-game-filters]');
filters?.addEventListener('click', (ev) => {
  const btn = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-filter]');
  if (!btn) return;
  const f = btn.dataset.filter!;
  filters.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  document.querySelectorAll<HTMLElement>('[data-games] > li').forEach((li) => {
    li.hidden = f !== 'all' && li.dataset.genre !== f;
    if (!li.hidden) li.classList.add('in');
  });
});

/* ---------- Twitch status + player facade ---------- */
const player = document.querySelector<HTMLElement>('[data-twitch-player]');
const channel = player?.dataset.channel ?? 'finland_tv';
async function checkTwitch() {
  const status = document.querySelector<HTMLElement>('[data-stream-status]');
  const text = document.querySelector<HTMLElement>('[data-stream-text]');
  const badge = document.querySelector<HTMLElement>('[data-live-badge]');
  try {
    const res = await fetch(`https://decapi.me/twitch/uptime/${channel}`, { cache: 'no-store' });
    const body = (await res.text()).trim();
    const live = res.ok && !/offline|error|not found/i.test(body);
    if (badge) badge.hidden = !live;
    status?.classList.toggle('is-live', live);
    if (text) text.textContent = live ? format(S.liveFor, { time: body }) : S.offline;
  } catch {
    if (text) text.textContent = S.offline;
  }
}
checkTwitch();

player?.querySelector('[data-load-player]')?.addEventListener('click', () => {
  const iframe = document.createElement('iframe');
  const parent = location.hostname || 'localhost';
  iframe.src = `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${parent}&muted=true&autoplay=true`;
  iframe.title = player.dataset.title ?? 'Twitch';
  iframe.allow = 'autoplay; fullscreen';
  iframe.allowFullscreen = true;
  player.replaceChildren(iframe);
  iframe.focus();
});

/* ---------- Discord live counts ---------- */
const nf = new Intl.NumberFormat(S.intl);
const pr = new Intl.PluralRules(S.intl);
document.querySelectorAll<HTMLElement>('[data-invite]').forEach(async (card) => {
  try {
    const res = await fetch(`https://discord.com/api/v10/invites/${card.dataset.invite}?with_counts=true`);
    if (!res.ok) return;
    const d = await res.json();
    const online = card.querySelector('[data-online]');
    const members = card.querySelector('[data-members]');
    if (online && d.approximate_presence_count != null) online.textContent = format(S.online, { n: nf.format(d.approximate_presence_count) });
    if (members && d.approximate_member_count != null) members.textContent = format(pr.select(d.approximate_member_count) === 'one' ? S.membersOne : S.members, { n: nf.format(d.approximate_member_count) });
  } catch { /* keep build-time numbers */ }
});

/* ---------- Visitor counter (GoatCounter) ---------- */
const counter = document.querySelector<HTMLElement>('[data-counter]');
if (counter) {
  const out = counter.querySelector<HTMLElement>('[data-odometer]')!;
  fetch(`https://${counter.dataset.counter}.goatcounter.com/counter/TOTAL.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d: { count: string }) => {
      const target = Number(String(d.count).replace(/\D/g, '')) || 0;
      if (reducedMotion.matches) return void (out.textContent = nf.format(target));
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / 1600);
        out.textContent = nf.format(Math.round(target * (1 - Math.pow(1 - p, 4))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    })
    .catch(() => counter.remove());
}

/* ---------- Easter eggs ---------- */
const bearBtn = document.querySelector<HTMLButtonElement>('[data-bear]');
function roar() {
  document.querySelectorAll('.hero-bear, .brand-bear').forEach((el) => {
    el.classList.remove('roaring');
    void (el as HTMLElement).offsetWidth;
    el.classList.add('roaring');
  });
  if (!reducedMotion.matches) {
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 600);
  }
  growl();
  toast(S.roar);
  if (scenic) scenic.burst();
}

function growl() {
  try {
    const ctx = new AudioContext();
    const len = ctx.sampleRate * 0.9;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.9);
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + 0.9);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9);
    noise.connect(filter);
    osc.connect(filter);
    filter.connect(gain).connect(ctx.destination);
    noise.start();
    osc.start();
    osc.stop(ctx.currentTime + 0.95);
    setTimeout(() => ctx.close(), 1200);
  } catch { /* audio not available */ }
}

let bearClicks = 0;
let bearTimer: number | undefined;
let snowing = false;
bearBtn?.addEventListener('click', async () => {
  bearClicks++;
  clearTimeout(bearTimer);
  bearTimer = window.setTimeout(() => (bearClicks = 0), 1500);
  bearBtn.querySelector('img')?.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(0.94) rotate(-3deg)' }, { transform: 'scale(1)' }],
    { duration: 260, easing: 'ease-out' },
  );
  if (bearClicks >= 5) {
    bearClicks = 0;
    if (reducedMotion.matches) return roar();
    scenic ??= (await import('./scenic')).createScenic();
    snowing = !snowing;
    scenic.snow(snowing);
    if (snowing) toast(S.snow);
  }
});

const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let kPos = 0;
addEventListener('keydown', (ev) => {
  const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  kPos = key === konami[kPos] ? kPos + 1 : key === konami[0] ? 1 : 0;
  if (kPos === konami.length) {
    kPos = 0;
    roar();
  }
});

initTerminal({
  setTheme,
  setMotion: (m) => setMotion(m),
  roar,
  snow: async () => {
    if (reducedMotion.matches) return false;
    scenic ??= (await import('./scenic')).createScenic();
    snowing = !snowing;
    scenic.snow(snowing);
    return snowing;
  },
});
