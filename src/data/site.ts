/**
 * Everything personal lives here: change links, handles and lists in this file,
 * the rest of the site reads from it.
 */
export const site = {
  name: 'Finland',
  url: 'https://finland6738.github.io',
  github: 'Finland6738',
  discordUsername: 'finland6738',
  /** Invite code of the server linked from the contact section. */
  personalServerInvite: 'ZuDV4ZSw4p',
  twitch: 'finland_tv',
  /** X handle without the @. Leave empty to hide the link. */
  x: '',
  /**
   * GoatCounter site code (the "xyz" in xyz.goatcounter.com). Leave empty to
   * disable the visitor counter. In GoatCounter settings, enable
   * "Allow adding visitor counts on your website".
   */
  goatcounter: '',
} as const;

export type CommunityRole = 'founder' | 'admin' | 'designer';

export interface Community {
  id: string;
  name: string;
  invite: string;
  roles: CommunityRole[];
  /** i18n key under community.items.<id> */
  lang: 'it' | 'intl' | 'multi';
  main?: boolean;
}

export const communities: Community[] = [
  { id: 'nebula', name: 'Nebula', invite: 'Cyuv7rKmBQ', roles: ['founder', 'admin'], lang: 'it', main: true },
  { id: 'finland', name: "Finland's server", invite: 'ZuDV4ZSw4p', roles: ['founder', 'designer'], lang: 'multi' },
  { id: 'sparkle', name: 'Sparkle', invite: 'Qk4Ba5dHmM', roles: ['admin'], lang: 'intl' },
];

export type Genre = 'mmorpg' | 'moba' | 'rts' | 'survival' | 'fps';

export interface Game {
  id: string;
  name: string;
  genre: Genre;
  icon: string;
  /** Pairs of [label key, value key] under gaming.fields / gaming.values */
  details: [string, string][];
  /** Shown first and highlighted. */
  favorite?: boolean;
}

export const games: Game[] = [
  { id: 'wow', name: 'World of Warcraft: Forever', genre: 'mmorpg', icon: 'swords', favorite: true,
    details: [['faction', 'horde'], ['realm', 'normal']] },
  { id: 'albion', name: 'Albion Online', genre: 'mmorpg', icon: 'shield',
    details: [['playstyle', 'albion']] },
  { id: 'lol', name: 'League of Legends', genre: 'moba', icon: 'strategy',
    details: [['role', 'support']] },
  { id: 'wildrift', name: 'Wild Rift', genre: 'moba', icon: 'stadia_controller',
    details: [['role', 'support']] },
  { id: 'aoe2', name: 'Age of Empires II', genre: 'rts', icon: 'castle',
    details: [['civ', 'huns']] },
  { id: 'valheim', name: 'Valheim', genre: 'survival', icon: 'carpenter',
    details: [['playstyle', 'valheim']] },
  { id: 'valorant', name: 'Valorant', genre: 'fps', icon: 'crisis_alert',
    details: [['main', 'killjoy']] },
  { id: 'overwatch', name: 'Overwatch', genre: 'fps', icon: 'music_note',
    details: [['main', 'lucio']] },
];

export const genreIcons: Record<Genre, string> = {
  mmorpg: 'swords', moba: 'strategy', rts: 'castle', survival: 'forest', fps: 'crisis_alert',
};
