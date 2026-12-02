/**
 * Build-time data from GitHub and Discord. Every call is cached for the whole
 * build and never throws: if a service is unreachable the site still builds and
 * the client refreshes what it can.
 */
import { site, communities } from '../data/site';

export interface RepoInfo {
  stars: number;
  language: string | null;
  updated: string;
  url: string;
  description: string | null;
}

export interface GuildInfo {
  name: string;
  members: number | null;
  online: number | null;
  icon: string | null;
}

async function getJson<T>(url: string, headers: Record<string, string> = {}): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'finland6738-site-build', ...headers } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

let reposPromise: Promise<Record<string, RepoInfo>> | undefined;

export function getRepos(): Promise<Record<string, RepoInfo>> {
  reposPromise ??= (async () => {
    const token = process.env.GITHUB_TOKEN;
    const data = await getJson<any[]>(
      `https://api.github.com/users/${site.github}/repos?per_page=100&sort=updated`,
      token ? { Authorization: `Bearer ${token}` } : {},
    );
    const out: Record<string, RepoInfo> = {};
    for (const r of data ?? []) {
      out[r.name] = {
        stars: r.stargazers_count ?? 0,
        language: r.language ?? null,
        updated: r.pushed_at ?? r.updated_at,
        url: r.html_url,
        description: r.description ?? null,
      };
    }
    return out;
  })();
  return reposPromise;
}

let guildsPromise: Promise<Record<string, GuildInfo | null>> | undefined;

export function getGuilds(): Promise<Record<string, GuildInfo | null>> {
  guildsPromise ??= (async () => {
    const entries = await Promise.all(
      communities.map(async (c) => {
        const d = await getJson<any>(`https://discord.com/api/v10/invites/${c.invite}?with_counts=true`);
        if (!d?.guild) return [c.id, null] as const;
        return [c.id, {
          name: d.guild.name,
          members: d.approximate_member_count ?? null,
          online: d.approximate_presence_count ?? null,
          icon: d.guild.icon ? `https://cdn.discordapp.com/icons/${d.guild.id}/${d.guild.icon}.webp?size=128` : null,
        }] as const;
      }),
    );
    return Object.fromEntries(entries);
  })();
  return guildsPromise;
}
