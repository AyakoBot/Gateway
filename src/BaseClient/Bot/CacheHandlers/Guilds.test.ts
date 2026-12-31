/* eslint-disable @typescript-eslint/naming-convention */
import { mock } from 'bun:test';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { ChannelFlags, GatewayDispatchEvents, GatewayIntentBits } from 'discord-api-types/v10';

import * as bots from '../../Cluster/bots.js';
import fakePresence from '../Dedupe/presence.fake.js';

const calls: string[] = [];
const currentBot = { key: bots.baseKey, intents: bots.defaultIntents };
let cachedVoices: { user_id: string; channel_id: string | null; at: number }[] = [];

const record =
 (command: string) =>
 (...args: unknown[]) =>
  calls.push([command, ...args].join(' '));

mock.module('../../Cluster/bots.js', () => ({ ...bots, currentBot }));
mock.module('../Cache.js', () => ({
 default: {
  guilds: { apiToR: () => null },
  channels: { apiToR: () => null },
  voices: {
   apiToR: (voice: object) => voice,
   key: (...ids: string[]) => `voice:${ids.join(':')}`,
   keystore: (guildId: string) => `voices:${guildId}`,
   history: (...ids: string[]) => `history:${ids.join(':')}`,
   getAll: async () => cachedVoices,
   getTimes: async (_: string, userId: string) =>
    cachedVoices.filter((voice) => voice.user_id === userId).map((voice) => voice.at),
   del: async (...ids: string[]) => record('forget')(...ids),
  },
  queueSync: (build: (pipeline: object) => void) =>
   build({
    hset: record('hset'),
    hexpire: record('hexpire'),
    set: (key: string) => record('set')(key),
    expire: () => undefined,
   }),
 },
}));
mock.module('../Client.js', () => ({
 api: {},
 botId: 'me',
 cache: {
  members: new Map(),
  emojis: new Map(),
  roles: new Map(),
  stickers: new Map(),
  sounds: new Map(),
 },
}));
mock.module('../Dedupe/presence.js', () => fakePresence(() => false));
mock.module('../../../Util/PriorityQueue/index.js', () => ({ priorityQueue: {} }));

const { default: handlers } = await import('./Guilds.js');

const join = async (payload: object = {}) => {
 const pending = await handlers[GatewayDispatchEvents.GuildCreate](
  {
   id: 'g',
   member_count: 5,
   members: [],
   channels: [],
   roles: [],
   emojis: [],
   stickers: [],
   soundboard_sounds: [],
   voice_states: [],
   threads: [],
   guild_scheduled_events: [],
   stage_instances: [],
   ...payload,
  } as never,
  0,
 );
 await Promise.all(pending);
};

const longAgo = Date.now() - 86400000;
const inVoice = (userId: string, channelId: string | null, at = longAgo) => ({
 user_id: userId,
 channel_id: channelId,
 at,
});
const forgotten = () => calls.filter((call) => call.startsWith('forget'));

beforeEach(() => {
 calls.length = 0;
 currentBot.key = bots.baseKey;
 currentBot.intents = bots.defaultIntents;
 cachedVoices = [];
});

test('a server that adds the main bot is listed at once', async () => {
 await join();
 assert.deepEqual(calls, ['hset guild-members g 5', 'hexpire guild-members 900 FIELDS 1 g']);
});

test('a plugin bot lists nothing', async () => {
 currentBot.key = 'TICKET_TOKEN';
 await join();
 assert.deepEqual(calls, []);
});

test('members who left voice while nobody listened are forgotten', async () => {
 cachedVoices = [inVoice('gone', 'c'), inVoice('here', 'c'), inVoice('left', null)];
 await join({ voice_states: [{ user_id: 'here', channel_id: 'c' }] });
 assert.deepEqual(forgotten(), ['forget g gone']);
 assert.ok(calls.includes('set voice:g:here:current'));
});

test('a voice channel the bot cannot see proves nothing', async () => {
 cachedVoices = [inVoice('unseen', 'secret')];
 await join({ channels: [{ id: 'secret', flags: ChannelFlags.ChannelObfuscated }] });
 assert.deepEqual(forgotten(), []);
});

test('a join that another bot has just reported stays', async () => {
 cachedVoices = [inVoice('fresh', 'c', Date.now() - 5000)];
 await join();
 assert.deepEqual(forgotten(), []);
});

test('a bot without voice events leaves the voice list alone', async () => {
 currentBot.key = 'WELCOME_TOKEN';
 currentBot.intents = GatewayIntentBits.Guilds;
 cachedVoices = [inVoice('gone', 'c')];
 await join({ voice_states: [{ user_id: 'here', channel_id: 'c' }] });
 assert.deepEqual(calls, []);
});
