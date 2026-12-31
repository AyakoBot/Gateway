import { mock, spyOn } from 'bun:test';
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import { GatewayDispatchEvents } from 'discord-api-types/v10';

import * as bots from '../../Cluster/bots.js';
import fakePresence from '../Dedupe/presence.fake.js';

const published: string[] = [];
const members = new Map<string, number>();
const state = { storing: async () => true as unknown };

mock.module('discord-hybrid-sharding', () => ({
 // eslint-disable-next-line @typescript-eslint/naming-convention
 getInfo: () => ({ CLUSTER: 0, SHARD_LIST: [0] }),
}));
mock.module('../../Cluster/bots.js', () => ({
 ...bots,
 dedupeEnabled: true,
 currentKey: 'TICKET_TOKEN',
 currentBot: bots.byKey('TICKET_TOKEN'),
}));
mock.module('../Cache.js', () => ({
 default: {
  logger: { debug: () => undefined },
  users: { set: () => state.storing() },
  cachePub: { publish: async (type: string) => published.push(type) },
 },
}));
mock.module('../Client.js', () => ({
 api: { rest: { on: () => undefined } },
 botId: 'me',
 cache: { members },
}));
mock.module('../Dedupe/presence.js', () => fakePresence(() => true));
mock.module('../Events/ready.js', () => ({ default: async () => undefined }));
mock.module('../../../Util/PriorityQueue/index.js', () => ({ priorityQueue: {} }));

const { default: metrics } = await import('../Metrics.js');
const { default: passOn } = await import('./index.js');

const handled = spyOn(metrics, 'eventHandled').mockImplementation(() => undefined);
const receive = async (t: GatewayDispatchEvents, d: object = { id: 'u' }) => {
 await passOn({ t, d } as never, 0);
 return handled.mock.calls.map(([type, outcome]) => `${type} ${outcome}`);
};

beforeEach(() => {
 handled.mockClear();
 published.length = 0;
 state.storing = async () => true;
});

after(() => handled.mockRestore());

test('a stored event is passed on and counted', async () => {
 assert.deepEqual(await receive(GatewayDispatchEvents.UserUpdate), ['USER_UPDATE delivered']);
 assert.deepEqual(published, ['USER_UPDATE']);

 const seconds = handled.mock.calls[0][2];
 assert.ok(seconds >= 0 && seconds < 5);
});

test('an event without a handler is passed on and counted', async () => {
 assert.deepEqual(await receive('SOMETHING_NEW' as never), ['SOMETHING_NEW delivered']);
 assert.deepEqual(published, ['SOMETHING_NEW']);
});

test('an event that another of our bots takes care of counts as a duplicate', async () => {
 assert.deepEqual(await receive(GatewayDispatchEvents.GuildDelete, { id: 'g' }), [
  'GUILD_DELETE duplicate',
 ]);
 assert.deepEqual(published, []);
});

test('a server this bot left is forgotten even if another of our bots stays', async () => {
 members.set('g', 5).set('down', 7);
 await receive(GatewayDispatchEvents.GuildDelete, { id: 'g' });
 await receive(GatewayDispatchEvents.GuildDelete, { id: 'down', unavailable: true });
 assert.deepEqual([...members.keys()], ['down']);
});

test('an event that cannot be stored is counted as lost and does not throw', async () => {
 state.storing = async () => {
  throw new Error('out of memory');
 };

 assert.deepEqual(await receive(GatewayDispatchEvents.UserUpdate), ['USER_UPDATE lost']);
 assert.deepEqual(published, []);
});
