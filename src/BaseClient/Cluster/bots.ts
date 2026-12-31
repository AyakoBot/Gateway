import { GatewayIntentBits } from 'discord-api-types/v10';
import 'dotenv/config';

const isDev = process.argv.includes('--dev');

export const baseKey = 'MAIN_TOKEN';

export const defaultIntents =
 GatewayIntentBits.Guilds |
 GatewayIntentBits.GuildMembers |
 GatewayIntentBits.GuildModeration |
 GatewayIntentBits.GuildExpressions |
 GatewayIntentBits.GuildIntegrations |
 GatewayIntentBits.GuildWebhooks |
 GatewayIntentBits.GuildInvites |
 GatewayIntentBits.GuildVoiceStates |
 GatewayIntentBits.GuildMessages |
 GatewayIntentBits.GuildMessageReactions |
 GatewayIntentBits.DirectMessages |
 GatewayIntentBits.DirectMessageReactions |
 GatewayIntentBits.MessageContent |
 GatewayIntentBits.GuildScheduledEvents |
 GatewayIntentBits.AutoModerationConfiguration |
 GatewayIntentBits.AutoModerationExecution |
 GatewayIntentBits.GuildMessageTyping |
 GatewayIntentBits.GuildMessagePolls;

export enum DedupeLens {
 Members = 'members',
 Content = 'content',
}

export interface BotConfig {
 key: string;
 token: string | undefined;
 intents: number;
 priority: Record<DedupeLens, number>;
 guildLogThread: string | undefined;
}

const definitions: Array<{
 key: string;
 token: string | undefined;
 intents?: number;
 guildLogThread?: string;
}> = [
 { key: baseKey, token: isDev ? process.env.DevToken : process.env.Token },
 {
  key: 'TICKET_TOKEN',
  token: process.env.TICKET_TOKEN,
  guildLogThread: '1554605476107395242',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.DirectMessages |
   GatewayIntentBits.MessageContent,
 },
 {
  key: 'INFO_TOKEN',
  token: process.env.INFO_TOKEN,
  guildLogThread: '1554605436253118564',
  intents: GatewayIntentBits.Guilds,
 },
 {
  key: 'AFK_TOKEN',
  token: process.env.AFK_TOKEN,
  guildLogThread: '1556693755300544512',
  intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages,
 },
 {
  key: 'RP_TOKEN',
  token: process.env.RP_TOKEN,
  guildLogThread: '1567701331056140309',
  intents: GatewayIntentBits.Guilds,
 },
 {
  key: 'WELCOME_TOKEN',
  token: process.env.WELCOME_TOKEN,
  guildLogThread: '1554605520453771314',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMembers |
   GatewayIntentBits.GuildModeration,
 },
 {
  key: 'ECONOMY_TOKEN',
  token: process.env.ECONOMY_TOKEN,
  guildLogThread: '1554605692977938512',
  intents:
   GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages | GatewayIntentBits.GuildMembers,
 },
 {
  key: 'CUSTOM_ROLES_TOKEN',
  token: process.env.CUSTOM_ROLES_TOKEN,
  guildLogThread: '1554605652612222996',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMembers |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.GuildMessageReactions |
   GatewayIntentBits.GuildVoiceStates,
 },
 {
  key: 'CONFESSIONS_TOKEN',
  token: process.env.CONFESSIONS_TOKEN,
  guildLogThread: '1554605606768480307',
  intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages,
 },
 {
  key: 'REMINDERS_TOKEN',
  token: process.env.REMINDERS_TOKEN,
  guildLogThread: '1556106975245373460',
  intents: GatewayIntentBits.Guilds,
 },
 {
  key: 'BUMP_REMINDERS_TOKEN',
  token: process.env.BUMP_REMINDERS_TOKEN,
  guildLogThread: '1557454283094360084',
  intents:
   GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages | GatewayIntentBits.MessageContent,
 },
 {
  key: 'GIVEAWAYS_TOKEN',
  token: process.env.GIVEAWAYS_TOKEN,
  guildLogThread: '1564711609367007232',
  intents:
   GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages | GatewayIntentBits.GuildVoiceStates,
 },
 {
  key: 'VERIFICATION_TOKEN',
  token: process.env.VERIFICATION_TOKEN,
  guildLogThread: '1564711516526084186',
  intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers,
 },
 {
  key: 'BOOSTERS_TOKEN',
  token: process.env.BOOSTERS_TOKEN,
  guildLogThread: '1585715467421622445',
  intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers,
 },
 {
  key: 'LEVELING_TOKEN',
  token: process.env.LEVELING_TOKEN,
  guildLogThread: '1585715469162385549',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMembers |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.GuildVoiceStates |
   GatewayIntentBits.MessageContent,
 },
 {
  key: 'VOICE_HUBS_TOKEN',
  token: process.env.VOICE_HUBS_TOKEN,
  guildLogThread: '1585715470529466408',
  intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildVoiceStates,
 },
 {
  key: 'SUGGESTIONS_TOKEN',
  token: process.env.SUGGESTIONS_TOKEN,
  guildLogThread: '1585715471922102336',
  intents: GatewayIntentBits.Guilds,
 },
 {
  key: 'AUTO_RESPONDER_TOKEN',
  token: process.env.AUTO_RESPONDER_TOKEN,
  guildLogThread: '1585715474304471242',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.GuildExpressions |
   GatewayIntentBits.MessageContent,
 },
 {
  key: 'STICKY_TOKEN',
  token: process.env.STICKY_TOKEN,
  guildLogThread: '1585715475764084970',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMembers |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.MessageContent,
 },
 {
  key: 'LOGGING_TOKEN',
  token: process.env.LOGGING_TOKEN,
  guildLogThread: '1585715477210996929',
 },
 {
  key: 'CATEGORY_ROLES_TOKEN',
  token: process.env.CATEGORY_ROLES_TOKEN,
  guildLogThread: '1585715478750437589',
  intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers,
 },
 {
  key: 'MODERATION_TOKEN',
  token: process.env.MODERATION_TOKEN,
  guildLogThread: '1586921240667627581',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMembers |
   GatewayIntentBits.GuildModeration |
   GatewayIntentBits.GuildVoiceStates |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.MessageContent,
 },
 {
  key: 'ANTI_SPAM_TOKEN',
  token: process.env.ANTI_SPAM_TOKEN,
  guildLogThread: '1586921241900753106',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildModeration |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.MessageContent,
 },
 {
  key: 'ANTI_RAID_TOKEN',
  token: process.env.ANTI_RAID_TOKEN,
  guildLogThread: '1586921243343593574',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMembers |
   GatewayIntentBits.GuildModeration,
 },
 {
  key: 'ANTI_VIRUS_TOKEN',
  token: process.env.ANTI_VIRUS_TOKEN,
  guildLogThread: '1586921244786425948',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildModeration |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.MessageContent,
 },
 {
  key: 'ANTI_INVITES_TOKEN',
  token: process.env.ANTI_INVITES_TOKEN,
  guildLogThread: '1586921246853955714',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildModeration |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.MessageContent |
   GatewayIntentBits.AutoModerationExecution,
 },
 {
  key: 'VOTE_PUNISH_TOKEN',
  token: process.env.VOTE_PUNISH_TOKEN,
  guildLogThread: '1586921248586207342',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildModeration |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.GuildMessageReactions,
 },
 {
  key: 'CENSOR_TOKEN',
  token: process.env.CENSOR_TOKEN,
  guildLogThread: '1586921250180304936',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.MessageContent |
   GatewayIntentBits.AutoModerationConfiguration |
   GatewayIntentBits.AutoModerationExecution,
 },
 {
  key: 'VOTES_TOKEN',
  token: process.env.VOTES_TOKEN,
  guildLogThread: '1586921251417628884',
  intents: GatewayIntentBits.Guilds,
 },
 {
  key: 'AUTO_ROLES_TOKEN',
  token: process.env.AUTO_ROLES_TOKEN,
  guildLogThread: '1586921252680110197',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMembers |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.MessageContent,
 },
 {
  key: 'UTILITY_TOKEN',
  token: process.env.UTILITY_TOKEN,
  guildLogThread: '1586921254982778880',
  intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMembers,
 },
 {
  key: 'SELF_ROLES_TOKEN',
  token: process.env.SELF_ROLES_TOKEN,
  guildLogThread: '1587671808147067032',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMembers |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.GuildMessageReactions,
 },
 {
  key: 'MESSAGE_BUILDERS_TOKEN',
  token: process.env.MESSAGE_BUILDERS_TOKEN,
  guildLogThread: '1587671809547960431',
  intents:
   GatewayIntentBits.Guilds |
   GatewayIntentBits.GuildMessages |
   GatewayIntentBits.MessageContent,
 },
];

const lensIntents: Record<DedupeLens, [GatewayIntentBits, GatewayIntentBits]> = {
 [DedupeLens.Members]: [GatewayIntentBits.GuildMembers, GatewayIntentBits.MessageContent],
 [DedupeLens.Content]: [GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers],
};

export const listsMembers = (intents: number): boolean =>
 (intents & GatewayIntentBits.GuildMembers) !== 0;

export const hearsVoice = (intents: number): boolean =>
 (intents & GatewayIntentBits.GuildVoiceStates) !== 0;

export const readsText = (intents: number): boolean =>
 (intents & GatewayIntentBits.MessageContent) !== 0;

const getRank = (intents: number, lens: DedupeLens): number => {
 const [lead, second] = lensIntents[lens];
 const hasLead = (intents & lead) !== 0;
 const hasSecond = (intents & second) !== 0;
 if (!hasLead && !hasSecond) return 4;
 if (!hasLead && hasSecond) return 3;
 if (hasLead && !hasSecond) return 2;
 return 1;
};

const getPriority = (index: number, intents: number, lens: DedupeLens): number =>
 index === 0 ? 0 : getRank(intents, lens) * definitions.length + index;

export const bots: BotConfig[] = definitions.map((d, i) => {
 const intents = (d.intents ?? defaultIntents) | GatewayIntentBits.DirectMessages;

 return {
  key: d.key,
  token: d.token,
  intents,
  priority: {
   [DedupeLens.Members]: getPriority(i, intents, DedupeLens.Members),
   [DedupeLens.Content]: getPriority(i, intents, DedupeLens.Content),
  },
  guildLogThread: d.guildLogThread,
 };
});

export const activeBots: BotConfig[] = bots.filter((b) => !!b.token);

export const byKey = (key: string): BotConfig | undefined => bots.find((b) => b.key === key);

export const priorityOf = (key: string, lens: DedupeLens): number =>
 byKey(key)?.priority[lens] ?? Number.MAX_SAFE_INTEGER;

export const currentKey: string =
 process.argv.find((a) => a.startsWith('--key='))?.slice('--key='.length) ?? baseKey;

export const currentBot: BotConfig | undefined = byKey(currentKey);

export const dedupeEnabled: boolean = activeBots.length > 1;
