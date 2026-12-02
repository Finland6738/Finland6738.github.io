import DiscordTimestamp from './DiscordTimestamp.astro';
import DiscordAnsi from './DiscordAnsi.astro';
import TeamBalancer from './TeamBalancer.astro';
import LootRoll from './LootRoll.astro';
import Aoe2Coach from './Aoe2Coach.astro';
import WowGuildLogo from './WowGuildLogo.astro';
import DiceRoller from './DiceRoller.astro';
import InitiativeTracker from './InitiativeTracker.astro';
import FantasyNames from './FantasyNames.astro';
import JsonFormatter from './JsonFormatter.astro';
import Encoder from './Encoder.astro';
import ColorConverter from './ColorConverter.astro';

export const toolComponents: Record<string, any> = {
  'discord-timestamp': DiscordTimestamp,
  'discord-ansi': DiscordAnsi,
  'team-balancer': TeamBalancer,
  'loot-roll': LootRoll,
  'aoe2-coach': Aoe2Coach,
  'wow-guild-logo': WowGuildLogo,
  'dice-roller': DiceRoller,
  'initiative-tracker': InitiativeTracker,
  'fantasy-names': FantasyNames,
  'json-formatter': JsonFormatter,
  'encoder': Encoder,
  'color-converter': ColorConverter,
};
