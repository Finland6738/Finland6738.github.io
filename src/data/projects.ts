/**
 * Repositories shown on the site. `repo` is the GitHub repository name;
 * stars, language and last update are fetched from GitHub at build time.
 * The tagline is translated: see projects.items.<id> in the locale files.
 */
export interface Project {
  id: string;
  repo: string;
  title: string;
  icon: string;
}

export const wowAddons: Project[] = [
  { id: 'accord', repo: 'azeroth-accord', title: 'Azeroth Accord', icon: 'groups' },
  { id: 'threatwarden', repo: 'azeroth-threatwarden', title: 'Threatwarden', icon: 'radar' },
  { id: 'prestige', repo: 'azeroth-prestige', title: 'Azeroth Prestige', icon: 'military_tech' },
  { id: 'guildFinder', repo: 'azeroth-guild-finder', title: 'Guild Finder', icon: 'person_add' },
  { id: 'unspoken', repo: 'azeroth-unspoken', title: 'Azeroth Unspoken', icon: 'auto_stories' },
  { id: 'dkp', repo: 'finland-dragon-credit-points', title: 'Dragon Credit Points', icon: 'balance' },
];

export const otherProjects: Project[] = [
  { id: 'wowProposal', repo: 'wow-forever-game-design-proposal', title: 'WoW: Forever design proposal', icon: 'rocket_launch' },
  { id: 'loreforge', repo: 'finland-loreforge', title: 'Loreforge', icon: 'history_edu' },
  { id: 'runeterra', repo: 'runeterra-codex', title: 'Runeterra Codex', icon: 'psychology' },
];
