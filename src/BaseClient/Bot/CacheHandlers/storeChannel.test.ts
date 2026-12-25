import { mock } from 'bun:test';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { ChannelFlags, ChannelType } from 'discord-api-types/v10';

import fakePresence from '../Dedupe/presence.fake.js';

type Entry = { id: string; name: string };

const channels = new Map<string, Entry>();
const threads = new Map<string, Entry>();
const shared = new Set<string>();
const statuses = new Map<string, string>();
const permissions = new Map<string, { id: string; command_id: string }>();

const store = (entries: Map<string, Entry>) => ({
 get: async (id: string) => entries.get(id) ?? null,
 set: async (entry: Entry) => {
  entries.set(entry.id, entry);
  return true;
 },
});

mock.module('../Cache.js', () => ({
 default: {
  channels: store(channels),
  threads: store(threads),
  channelStatus: {
   delAll: async () => statuses.clear(),
   set: async (_guild: string, id: string, status: string) => statuses.set(id, status),
  },
  commandPermissions: {
   getAll: async () => [...permissions.values()],
   del: async (command: string, id: string) => permissions.delete(`${command}:${id}`),
   set: async (entry: { id: string }, _guild: string, command: string) =>
    // eslint-disable-next-line @typescript-eslint/naming-convention
    permissions.set(`${command}:${entry.id}`, { ...entry, command_id: command }),
  },
 },
}));
mock.module('../Dedupe/presence.js', () => fakePresence((id) => shared.has(id)));

const { default: storeChannel, storeInteractionThread } = await import('./storeChannel.js');
const { default: storeCommandPermissions } = await import('./storeCommandPermissions.js');
const { default: channelEvents } = await import('./Channel.js');

const channel = (name: string, flags = 0) =>
 // eslint-disable-next-line @typescript-eslint/naming-convention
 ({ id: 'c', guild_id: 'g', type: ChannelType.GuildText, name, flags }) as never;

const hidden = channel('___hidden___', ChannelFlags.ChannelObfuscated);

beforeEach(() => {
 channels.clear();
 threads.clear();
 shared.clear();
 statuses.clear();
 permissions.clear();
});

test('a bot that cannot see a channel does not hide it from the others', async () => {
 shared.add('g');
 await storeChannel(channel('general'));
 await storeChannel(hidden);

 assert.equal(channels.get('c')?.name, 'general');
});

test('a channel nobody has described yet is stored even when hidden', async () => {
 shared.add('g');
 await storeChannel(hidden);

 assert.equal(channels.get('c')?.name, '___hidden___');
});

test('a full version always replaces what is stored', async () => {
 shared.add('g');
 await storeChannel(hidden);
 await storeChannel(channel('general'));

 assert.equal(channels.get('c')?.name, 'general');
});

test('the only bot of a server losing access is remembered', async () => {
 await storeChannel(channel('general'));
 await storeChannel(hidden);

 assert.equal(channels.get('c')?.name, '___hidden___');
});

test('the partial thread of an interaction only fills a gap', async () => {
 const thread = (name: string) => ({ id: 't', type: ChannelType.PublicThread, name }) as never;

 await storeInteractionThread(thread('first'), 'g');
 await storeInteractionThread(thread('second'), 'g');

 // eslint-disable-next-line @typescript-eslint/naming-convention
 assert.deepEqual(threads.get('t') as unknown, { id: 't', type: 11, name: 'first', guild_id: 'g' });
});

test('the partial channel of an interaction is never stored', async () => {
 await storeInteractionThread(channel('general'), 'g');

 assert.equal(channels.size + threads.size, 0);
});

test('a list of voice statuses replaces the old one only when a single bot is there', async () => {
 const listed = async () =>
  Promise.all(
   await channelEvents.CHANNEL_STATUSES(
    // eslint-disable-next-line @typescript-eslint/naming-convention
    { guild_id: 'g', channels: [{ id: 'seen', status: 'new' }] },
    undefined,
   ),
  );

 statuses.set('unseen', 'old');
 shared.add('g');
 await listed();
 assert.deepEqual([...statuses.keys()], ['unseen', 'seen']);

 shared.clear();
 await listed();
 assert.deepEqual([...statuses.keys()], ['seen']);
});

test('a command permission taken away no longer counts', async () => {
 const update = (id: string, users: string[]) =>
  storeCommandPermissions({
   id,
   permissions: users.map((user) => ({ id: user, type: 2, permission: true })),
   // eslint-disable-next-line @typescript-eslint/naming-convention
   ...{ application_id: 'app', guild_id: 'g' },
  });

 await update('ban', ['first', 'second']);
 await update('kick', ['first']);
 await update('ban', ['second']);

 assert.deepEqual([...permissions.keys()], ['ban:second', 'kick:first']);
});
