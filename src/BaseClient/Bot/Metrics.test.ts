import { jest, mock } from 'bun:test';
import assert from 'node:assert/strict';
import { before, test } from 'node:test';

import { GatewayDispatchEvents } from 'discord-api-types/v10';

import { EventOutcome } from '../../Util/eventOutcome.js';
import * as bots from '../Cluster/bots.js';

const published = new Map<string, string>();
const cache = {
 members: new Map([
  ['a', 10],
  ['b', 5],
 ]),
 emojis: new Map([['a', 3]]),
 roles: new Map([['a', 4]]),
 stickers: new Map(),
 sounds: new Map([['b', 2]]),
};

mock.module('discord-hybrid-sharding', () => ({
 // eslint-disable-next-line @typescript-eslint/naming-convention
 getInfo: () => ({ CLUSTER: 0, SHARD_LIST: [0, 1] }),
}));
mock.module('../Cluster/bots.js', () => ({ ...bots, currentKey: 'TICKET_TOKEN' }));
mock.module('./Client.js', () => ({ cache }));
mock.module('./Cache.js', () => ({
 default: {
  cacheDb: {
   set: async (key: string, text: string) => published.set(key, text),
   sadd: async () => 1,
   getQueueSize: () => 9,
  },
 },
}));
mock.module('../../Util/PriorityQueue/index.js', () => ({
 priorityQueue: { getStats: () => ({ gatewayQueue: 7, restQueue: 8, activeRestRequests: 1 }) },
}));

const { ConnectionChange, default: metrics } = await import('./Metrics.js');

let text = '';
const value = (name: string, labels: string) =>
 text
  .split('\n')
  .find((line) => line.startsWith(`ayako_gateway_${name}{`) && line.includes(labels))
  ?.split(' ')
  .at(-1);

before(async () => {
 jest.useFakeTimers();
 metrics.start();

 metrics.eventHandled(GatewayDispatchEvents.MessageCreate, EventOutcome.Delivered, 0.1);
 metrics.eventHandled(GatewayDispatchEvents.MessageCreate, EventOutcome.Delivered, 0.1);
 metrics.eventHandled(GatewayDispatchEvents.MessageCreate, EventOutcome.Duplicate, 3);
 metrics.connectionChanged(ConnectionChange.Ready, 0);
 metrics.connectionChanged(ConnectionChange.Ready, 1);
 metrics.connectionChanged(ConnectionChange.Closed, 1, 4000);
 metrics.connectionChanged(ConnectionChange.Failed, 0);
 metrics.heartbeat(120, 0);
 metrics.serverChanged('joined');
 metrics.userInstallCount(44);
 metrics.userAuthCount(55);

 jest.advanceTimersByTime(20_000);
 jest.useRealTimers();
 await new Promise((resolve) => setTimeout(resolve, 50));
 text = published.get('metrics:gateway:ticket:0') ?? '';
});

test('every number names its bot and process', () => {
 const numbers = text.split('\n').filter((line) => line && !line.startsWith('#'));

 assert.ok(numbers.length > 40);
 assert.deepEqual(
  numbers.filter((line) => !line.includes('bot="ticket"') || !line.includes('cluster="0"')),
  [],
 );
});

test('events are counted by what happened to them', () => {
 assert.equal(value('events_total', 'event="MESSAGE_CREATE",outcome="delivered"'), '2');
 assert.equal(value('events_total', 'event="MESSAGE_CREATE",outcome="duplicate"'), '1');
});

test('only delivered events count for the time until an event is passed on', () => {
 assert.equal(value('event_delivery_seconds_count', 'bot'), '2');
});

test('a shard is connected from ready until it closes, and an error changes nothing', () => {
 assert.equal(value('shard_connected', 'shard="0"'), '1');
 assert.equal(value('shard_connected', 'shard="1"'), '0');
 assert.equal(value('connection_changes_total', 'change="closed",code="4000"'), '1');
 assert.equal(value('connection_changes_total', 'change="error",code="none"'), '1');
});

test('the heartbeat is given in seconds', () => {
 assert.equal(value('heartbeat_seconds', 'shard="0"'), '0.12');
});

test('what the bot sees is read when the numbers are published', () => {
 assert.equal(value('servers', 'bot'), '2');
 assert.equal(value('members', 'bot'), '15');
 assert.equal(value('emojis', 'bot'), '3');
 assert.equal(value('roles', 'bot'), '4');
 assert.equal(value('stickers', 'bot'), '0');
 assert.equal(value('sounds', 'bot'), '2');
});

test('joined servers and the people who use the bot are counted', () => {
 assert.equal(value('server_changes_total', 'change="joined"'), '1');
 assert.equal(value('users', 'kind="installed"'), '44');
 assert.equal(value('users', 'kind="authorized"'), '55');
});

test('the length of every queue is known', () => {
 assert.equal(value('queue_length', 'queue="member-lists"'), '7');
 assert.equal(value('queue_length', 'queue="server-data"'), '8');
 assert.equal(value('queue_length', 'queue="server-data-running"'), '1');
 assert.equal(value('queue_length', 'queue="redis"'), '9');
});
