/**
 * Tool registry. To add a tool:
 * 1. create src/tools/<slug>.astro (markup + <script>),
 * 2. add it here and in src/tools/components.ts,
 * 3. add strings under tools.<slug> in src/i18n/locales/en.json (other locales fall back to English).
 */
export const categories = [
  { id: 'discord', icon: 'forum' },
  { id: 'gaming', icon: 'sports_esports' },
  { id: 'ttrpg', icon: 'casino' },
  { id: 'dev', icon: 'terminal' },
] as const;

export type CategoryId = (typeof categories)[number]['id'];

export interface ToolDef {
  slug: string;
  category: CategoryId;
  icon: string;
}

export const tools: ToolDef[] = [
  { slug: 'discord-timestamp', category: 'discord', icon: 'schedule' },
  { slug: 'discord-ansi', category: 'discord', icon: 'format_color_text' },
  { slug: 'team-balancer', category: 'gaming', icon: 'diversity_3' },
  { slug: 'loot-roll', category: 'gaming', icon: 'military_tech' },
  { slug: 'aoe2-coach', category: 'gaming', icon: 'castle' },
  { slug: 'wow-guild-logo', category: 'gaming', icon: 'shield' },
  { slug: 'dice-roller', category: 'ttrpg', icon: 'casino' },
  { slug: 'initiative-tracker', category: 'ttrpg', icon: 'format_list_numbered' },
  { slug: 'fantasy-names', category: 'ttrpg', icon: 'history_edu' },
  { slug: 'json-formatter', category: 'dev', icon: 'data_object' },
  { slug: 'encoder', category: 'dev', icon: 'swap_horiz' },
  { slug: 'color-converter', category: 'dev', icon: 'palette' },
];
