import { mock } from 'bun:test';
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import { PermissionFlagsBits } from 'discord-api-types/v10';

import fakePresence from '../../BaseClient/Bot/Dedupe/presence.fake.js';

import type { GuildTaskName } from './types.js';

const deleted: string[] = [];
const stored: string[] = [];
const shared = new Set<string>();
let permissions = 0n;

const entity = (name: string) => ({
 keystore: () => `keystore:${name}`,
 key: (id: string) => `cache:${name}:${id}`,
 getAll: async () => [{ id: 'old', channel_id: 'old' }],
 getAllGuildKeys: async () => ({ keystoreKeys: [`keystore:${name}`], dataKeys: [`${name}:old`] }),
 set: (entry: { id: string }) => stored.push(`${name}:${entry.id}`),
});

const list = (id: string) => async () => [{ id, permissions: [{ id }] }];

mock.module('../../BaseClient/Bot/Cache.js', () => ({
 default: {
  automods: entity('automods'),
  channels: entity('channels'),
  commandPermissions: entity('commandPermissions'),
  events: entity('events'),
  roles: entity('roles'),
  stages: entity('stages'),
  threads: entity('threads'),
  channelStatus: { delAll: async () => deleted.push('statuses') },
  cacheDb: {
   getQueueSize: () => 0,
   hkeys: async () => ['old'],
   del: async (...keys: string[]) => deleted.push(...keys),
  },
 },
}));
mock.module('../../BaseClient/Bot/Client.js', () => ({
 api: {
  rest: { on: () => undefined },
  applicationCommands: { getGuildCommandsPermissions: list('new') },
  guilds: {
   getActiveThreads: async () => ({ threads: [{ id: 'new' }] }),
   getAutoModerationRules: list('new'),
   getChannels: list('new'),
   getRoles: list('new'),
   getScheduledEvents: list('new'),
  },
  stageInstances: { get: async () => ({ id: 'new' }) },
 },
 botId: 'me',
 cache: { user: { id: 'me' } },
}));
mock.module('../../BaseClient/Bot/Dedupe/presence.js', () => fakePresence((id) => shared.has(id)));
mock.module('../requestEventSubscribers.js', () => ({ default: async () => [] }));
mock.module('../requestVoiceChannelStatuses.js', () => ({ default: async () => undefined }));
mock.module('@ayako/utility', () => ({
 getGuildPerms: async () => ({ response: permissions }),
 getRandom: () => 1,
}));

const { restQueue } = await import('./RestQueue.js');
restQueue.start();
after(() => restQueue.stop());

const run = async (task: GuildTaskName) => {
 restQueue.enqueueGuildTask('g', 1, task);
 while (restQueue.size || restQueue.active) await new Promise((done) => setTimeout(done, 5));
};

beforeEach(() => {
 deleted.length = 0;
 stored.length = 0;
 shared.clear();
 permissions = 0n;
});

const limited: GuildTaskName[] = [
 'channels',
 'threads',
 'scheduled-events',
 'stage-instances',
 'command-permissions',
];

for (const task of limited) {
 test(`${task}: a bot that sees less adds to a shared server and removes nothing`, async () => {
  shared.add('g');
  await run(task);

  assert.deepEqual(deleted, []);
  assert.equal(stored.length, 1);
 });

 test(`${task}: the only bot of a server replaces the list`, async () => {
  await run(task);

  assert.notEqual(deleted.length, 0);
  assert.equal(stored.length, 1);
 });
}

test('channel-status: a bot that sees less wipes nothing in a shared server', async () => {
 shared.add('g');
 await run('channel-status');
 assert.deepEqual(deleted, []);

 shared.clear();
 await run('channel-status');
 assert.deepEqual(deleted, ['statuses']);
});

test('roles are the same for every bot and are always replaced', async () => {
 shared.add('g');
 await run('roles');

 assert.notEqual(deleted.length, 0);
});

test('Administrator counts as every permission', async () => {
 await run('auto-moderation');
 assert.deepEqual(stored, []);

 permissions = PermissionFlagsBits.Administrator;
 await run('auto-moderation');
 assert.deepEqual(stored, ['automods:new']);
});
