import {
 botLabel,
 cappedLabel,
 countFromZero,
 measureFromZero,
 quietly,
 startPublishingMetrics,
} from '@ayako/utility';
import { getInfo } from 'discord-hybrid-sharding';
import { collectDefaultMetrics, Counter, Gauge, Histogram, Registry } from 'prom-client';

import { EventOutcome } from '../../Util/eventOutcome.js';
import { priorityQueue } from '../../Util/PriorityQueue/index.js';
import { currentKey } from '../Cluster/bots.js';

import redis from './Cache.js';
import { cache } from './Client.js';

export enum ConnectionChange {
 Ready = 'ready',
 Resumed = 'resumed',
 Closed = 'closed',
 Failed = 'error',
 SocketFailed = 'socket-error',
}

enum QueueName {
 MemberLists = 'member-lists',
 ServerData = 'server-data',
 ServerDataRunning = 'server-data-running',
 Redis = 'redis',
}

enum UserKind {
 Installed = 'installed',
 Authorized = 'authorized',
}

const prefix = 'ayako_gateway_';
const eventLimit = 150;
const noCode = 'none';
const bot = botLabel(currentKey);
const cluster = String(getInfo().CLUSTER);
const registry = new Registry();
const registers = [registry];

registry.setDefaultLabels({ bot, cluster });

const connectedAfter: Partial<Record<ConnectionChange, number>> = {
 [ConnectionChange.Ready]: 1,
 [ConnectionChange.Resumed]: 1,
 [ConnectionChange.Closed]: 0,
};

const eventLabel = cappedLabel(eventLimit);

const countEvent = countFromZero(
 new Counter({
  name: `${prefix}events_total`,
  help:
   'Events this bot received from Discord, by what happened to them. delivered: at least one of our programs received it. nobody: no program was listening. duplicate: another bot in the same server had already passed it on, which is normal for servers with several of our bots. skipped: dropped on purpose while an empty cache was being filled. failed: Redis did not accept it. lost: the cache could not store it, so it was not passed on. failed, lost and nobody should stay at 0.',
  labelNames: ['event', 'outcome'],
  registers,
 }),
);

const measureDelivery = measureFromZero(
 new Histogram({
  name: `${prefix}event_delivery_seconds`,
  help:
   'Time from receiving an event to passing it on through Redis. Up to 2 seconds are normal for bots that share a server with a bot of higher priority, because they wait for that bot first.',
  buckets: [0.05, 0.25, 0.5, 1, 2.5, 10],
  registers,
 }),
);

const shardConnected = new Gauge({
 name: `${prefix}shard_connected`,
 help: '1 while the connection of this shard to Discord is up, otherwise 0.',
 labelNames: ['shard'],
 registers,
});

const countConnection = countFromZero(
 new Counter({
  name: `${prefix}connection_changes_total`,
  help:
   'What happened to the connections to Discord. ready: a new session. resumed: continued without losing events. closed: with the close code. error and socket-error: problems while connected. A few closed and resumed per day are normal, many ready are not.',
  labelNames: ['change', 'code'],
  registers,
 }),
);

const heartbeatSeconds = new Gauge({
 name: `${prefix}heartbeat_seconds`,
 help: 'Round trip of the last heartbeat to Discord. Normal is below 0.3.',
 labelNames: ['shard'],
 registers,
});

const countServerChange = countFromZero(
 new Counter({
  name: `${prefix}server_changes_total`,
  help: 'Servers that added this bot (joined) or removed it (left).',
  labelNames: ['change'],
  registers,
 }),
);

const users = new Gauge({
 name: `${prefix}users`,
 help:
  'People who added this bot to their own account (installed) or allowed it to read their account (authorized). Discord gives rounded numbers, read every 10 minutes.',
 labelNames: ['kind'],
 registers,
});

const queueReaders: Record<QueueName, () => number> = {
 [QueueName.MemberLists]: () => priorityQueue.getStats().gatewayQueue,
 [QueueName.ServerData]: () => priorityQueue.getStats().restQueue,
 [QueueName.ServerDataRunning]: () => priorityQueue.getStats().activeRestRequests,
 [QueueName.Redis]: () => redis.cacheDb.getQueueSize(),
};

new Gauge({
 name: `${prefix}queue_length`,
 help:
  'Work that waits in this bot process. member-lists: servers whose members are still to be loaded. server-data: roles, channels and so on still to be loaded. server-data-running: requests in progress, at most 5. redis: commands waiting for Redis. All of them grow after a start and should then fall to about 0.',
 labelNames: ['queue'],
 registers,
 collect() {
  Object.values(QueueName).forEach((queue) => this.set({ queue }, queueReaders[queue]()));
 },
});

const sumOf = (counts: Map<string, number>): number =>
 [...counts.values()].reduce((sum, count) => sum + count, 0);

const readings: Record<string, { help: string; read: () => number }> = {
 servers: { help: 'Servers this bot is in and has loaded.', read: () => cache.members.size },
 members: {
  help:
   'Members of all servers this bot is in. A person in two servers counts twice, and adding up bots counts shared servers several times.',
  read: () => sumOf(cache.members),
 },
 emojis: { help: 'Emojis of all servers this bot is in.', read: () => sumOf(cache.emojis) },
 roles: { help: 'Roles of all servers this bot is in.', read: () => sumOf(cache.roles) },
 stickers: { help: 'Stickers of all servers this bot is in.', read: () => sumOf(cache.stickers) },
 sounds: {
  help: 'Soundboard sounds of all servers this bot is in.',
  read: () => sumOf(cache.sounds),
 },
};

Object.entries(readings).forEach(
 ([name, { help, read }]) =>
  new Gauge({
   name: `${prefix}${name}`,
   help,
   registers,
   collect() {
    this.set(read());
   },
  }),
);

export default {
 start: () => {
  collectDefaultMetrics({ register: registry, prefix });
  getInfo().SHARD_LIST.forEach((shard) => shardConnected.set({ shard: String(shard) }, 0));
  startPublishingMetrics.call(redis.cacheDb, `gateway:${bot}:${cluster}`, () =>
   registry.metrics(),
  );
 },

 eventHandled: quietly((type: string, outcome: EventOutcome, seconds: number) => {
  countEvent({ event: eventLabel(type), outcome });
  if (outcome === EventOutcome.Delivered) measureDelivery({}, seconds);
 }),

 connectionChanged: quietly((change: ConnectionChange, shard: number, code?: number) => {
  countConnection({ change, code: String(code ?? noCode) });

  const connected = connectedAfter[change];
  if (connected !== undefined) shardConnected.set({ shard: String(shard) }, connected);
 }),

 heartbeat: quietly((latencyMs: number, shard: number) =>
  heartbeatSeconds.set({ shard: String(shard) }, latencyMs / 1000),
 ),

 serverChanged: quietly((change: string) => countServerChange({ change })),

 userInstallCount: (count: number) => users.set({ kind: UserKind.Installed }, count),
 userAuthCount: (count: number) => users.set({ kind: UserKind.Authorized }, count),
};
