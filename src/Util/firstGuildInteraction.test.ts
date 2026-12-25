import { mock } from 'bun:test';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import fakePresence from '../BaseClient/Bot/Dedupe/presence.fake.js';

const fields = new Set<string>();
const shared = new Set<string>();
const refreshed: string[] = [];

const hsetnx = (hash: string, field: string): number => {
 const fresh = !fields.has(`${hash}:${field}`);
 fields.add(`${hash}:${field}`);
 return Number(fresh);
};

mock.module('../BaseClient/Bot/Cache.js', () => ({
 default: {
  execPipeline: async (build: (pipeline: object) => void) => {
   const results: number[] = [];
   build({
    call: (command: string, hash: string, field: string) =>
     results.push(command === 'hsetnx' ? hsetnx(hash, field) : 1),
   });
   return results;
  },
  cacheDb: {
   hdel: async (hash: string, ...names: string[]) =>
    names.filter((name) => fields.delete(`${hash}:${name}`)).length,
  },
 },
}));
mock.module('../BaseClient/Bot/Client.js', () => ({
 api: {},
 botId: 'me',
 cache: { members: new Map() },
}));
mock.module('../BaseClient/Bot/Dedupe/presence.js', () => fakePresence((id) => shared.has(id)));
mock.module('./PriorityQueue/index.js', () => ({
 priorityQueue: {
  enqueueGuildTasks: (id: string) => refreshed.push(id),
  enqueueMembers: async () => undefined,
 },
}));

const { default: firstGuildInteraction, forgetGuildInteraction } =
 await import('./firstGuildInteraction.js');

beforeEach(() => {
 fields.clear();
 shared.clear();
 refreshed.length = 0;
});

test('a server is refreshed once', async () => {
 assert.equal(await firstGuildInteraction('g'), true);
 assert.equal(await firstGuildInteraction('g'), false);
 assert.deepEqual(refreshed, ['g']);
});

test('in a shared server a bot refreshes what it sees, whoever came first', async () => {
 shared.add('g');
 fields.add('guild-interacts:g').add('guild-interacts:g:other');

 assert.equal(await firstGuildInteraction('g'), true);
 assert.equal(await firstGuildInteraction('g'), false);
});

test('a server that left starts over when it returns', async () => {
 await firstGuildInteraction('g');
 fields.add('guild-members-requested:g');
 await forgetGuildInteraction('g');

 assert.equal(fields.size, 0);
 assert.equal(await firstGuildInteraction('g'), true);
});
