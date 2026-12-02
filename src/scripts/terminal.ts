import { format, store } from './util';
import { roll, describe } from './dice';

interface Actions {
  setTheme(t: 'dark' | 'light'): void;
  setMotion(m: 'scenic' | 'balanced'): void;
  roar(): void;
  snow(): Promise<boolean>;
}

const LOCALES = ['en', 'it', 'de', 'es', 'fr', 'pt', 'zh', 'ko', 'ja'];
const SECTIONS = ['about', 'projects', 'gaming', 'community', 'stream', 'tools', 'contact'];

export function initTerminal(actions: Actions) {
  const dialog = document.querySelector<HTMLDialogElement>('[data-terminal]');
  if (!dialog) return;
  const out = dialog.querySelector<HTMLElement>('[data-terminal-out]')!;
  const form = dialog.querySelector<HTMLFormElement>('[data-terminal-form]')!;
  const input = form.querySelector<HTMLInputElement>('input')!;
  const T = JSON.parse(dialog.dataset.i18n ?? '{}') as Record<string, string>;
  const lang = document.documentElement.lang.split('-')[0];
  const history: string[] = [];
  let hIndex = 0;
  let greeted = false;

  const print = (text: string, cls = '') => {
    const line = document.createElement('div');
    if (cls) line.className = cls;
    line.textContent = text;
    out.append(line);
    out.scrollTop = out.scrollHeight;
  };
  const printLink = (label: string, href: string) => {
    const line = document.createElement('div');
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    a.target = '_blank';
    a.rel = 'noopener';
    line.append(a);
    out.append(line);
  };

  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    if (!greeted) {
      print(T.welcome, 'ok');
      greeted = true;
    }
    input.focus();
  };
  const close = () => dialog.close();

  document.querySelectorAll('[data-open-terminal]').forEach((b) => b.addEventListener('click', open));
  dialog.querySelector('[data-close-terminal]')?.addEventListener('click', close);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });

  addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement).tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable;
    if (!typing && (e.key === '~' || e.key === '`' || e.key === 'º' || e.key === '\\')) {
      e.preventDefault();
      open();
    }
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && history.length) {
      hIndex = Math.max(0, hIndex - 1);
      input.value = history[hIndex] ?? '';
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      hIndex = Math.min(history.length, hIndex + 1);
      input.value = history[hIndex] ?? '';
      e.preventDefault();
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const line = input.value.trim();
    input.value = '';
    if (!line) return;
    history.push(line);
    hIndex = history.length;
    print(`$ ${line}`, 'cmd');
    const [cmdRaw, ...args] = line.replace(/^\//, '').split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = args.join(' ');

    switch (cmd) {
      case 'help':
        print(T.help);
        break;
      case 'whoami':
        print(T.whoami);
        break;
      case 'ls':
        print(SECTIONS.join('  '));
        break;
      case 'cd': {
        const target = arg.replace(/^[#/]/, '');
        if (!SECTIONS.includes(target)) { print(format(T.noSection, { name: target || '?' }), 'err'); break; }
        close();
        const el = document.getElementById(target);
        if (el) el.scrollIntoView();
        else location.href = target === 'tools' ? `/${lang}/tools/` : `/${lang}/#${target}`;
        break;
      }
      case 'roll': {
        const r = roll(arg || '1d20');
        if (!r) print(T.rollUsage, 'err');
        else print(`${describe(r)} = ${r.total}`, 'ok');
        break;
      }
      case 'theme':
        if (arg === 'dark' || arg === 'light') { actions.setTheme(arg); print(format(T.done, { v: arg }), 'ok'); }
        else print('theme dark | theme light', 'err');
        break;
      case 'motion':
        if (arg === 'scenic' || arg === 'balanced') { actions.setMotion(arg); print(format(T.done, { v: arg }), 'ok'); }
        else print('motion scenic | motion balanced', 'err');
        break;
      case 'lang':
        if (LOCALES.includes(arg)) {
          store.set('lang', arg);
          location.href = location.pathname.replace(/^\/[a-z]{2}\//, `/${arg}/`);
        } else print(`lang ${LOCALES.join(' | ')}`, 'err');
        break;
      case 'discord':
        printLink('discord.gg/Cyuv7rKmBQ (Nebula)', 'https://discord.gg/Cyuv7rKmBQ');
        printLink("discord.gg/ZuDV4ZSw4p (Finland's server)", 'https://discord.gg/ZuDV4ZSw4p');
        break;
      case 'twitch':
        printLink('twitch.tv/finland_tv', 'https://www.twitch.tv/finland_tv');
        break;
      case 'github':
        printLink('github.com/Finland6738', 'https://github.com/Finland6738');
        break;
      case 'roar':
        actions.roar();
        print('ROOOAAARRR!', 'ok');
        break;
      case 'snow':
        print((await actions.snow()) ? T.snowOn : T.snowOff, 'ok');
        break;
      case 'date':
        print(new Date().toLocaleString(document.documentElement.lang));
        break;
      case 'gg':
        print('gg wp o7', 'ok');
        break;
      case 'sudo':
        print(T.sudo, 'err');
        break;
      case 'echo':
        print(arg);
        break;
      case 'clear':
        out.replaceChildren();
        break;
      case 'exit':
      case 'quit':
        print(T.bye);
        setTimeout(close, 400);
        break;
      default:
        print(format(T.unknown, { cmd: cmdRaw }), 'err');
    }
  });
}
