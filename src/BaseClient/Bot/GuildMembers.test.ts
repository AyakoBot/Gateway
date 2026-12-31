import { mock } from 'bun:test';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import * as bots from '../Cluster/bots.js';

const calls: string[] = [];
const members = new Map<string, number>();
const currentBot = { key: bots.baseKey };
let run: () => Promise<void> = async () => undefined;

const record =
 (command: string) =>
 (...args: unknown[]) =>
  calls.push([command, ...args].join(' '));

mock.module('node-schedule', () => ({
 scheduleJob: (_name: string, _rule: string, job: () => Promise<void>) => {
  run = job;
 },
}));
mock.module('../Cluster/bots.js', () => ({ ...bots, currentBot }));
mock.module('./Cache.js', () => ({
 default: {
  guilds: { key: (id: string) => `cache:guilds:${id}` },
  execPipeline: async (build: (pipeline: object) => void) =>
   build({ hset: record('hset'), hexpire: record('hexpire'), expire: record('expire') }),
 },
}));
mock.module('./Client.js', () => ({ api: {}, botId: 'me', cache: { members } }));

await import('./GuildMembers.js');

beforeEach(() => {
 calls.length = 0;
 members.clear();
 currentBot.key = bots.baseKey;
});

test('every known server keeps its member count and its cached entry', async () => {
 members.set('a', 5).set('b', 7);
 await run();
 assert.deepEqual(calls.sort(), [
  'expire cache:guilds:a:current 604800',
  'expire cache:guilds:b:current 604800',
  'hexpire guild-members 900 FIELDS 2 a b',
  'hset guild-members a 5',
  'hset guild-members b 7',
 ]);
});

test('a plugin bot only keeps the cached entries', async () => {
 currentBot.key = 'TICKET_TOKEN';
 members.set('a', 5);
 await run();
 assert.deepEqual(calls, ['expire cache:guilds:a:current 604800']);
});

test('nothing is sent before the first server is known', async () => {
 await run();
 assert.deepEqual(calls, []);
});
