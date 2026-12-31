import { mock } from 'bun:test';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { GatewayDispatchEvents } from 'discord-api-types/v10';

import { EventOutcome } from './eventOutcome.js';

const priorityQueue = { isColdStart: false };
mock.module('./PriorityQueue/index.js', () => ({ priorityQueue }));

const { default: emit } = await import('./EventBus.js');

const published: string[] = [];
const send = (publish: () => Promise<number>) =>
 emit.call(
  {
   logger: { debug: () => undefined },
   cachePub: {
    publish: (type: string, data: string) => {
     published.push(`${type} ${data}`);
     return publish();
    },
   },
  } as never,
  GatewayDispatchEvents.UserUpdate,
  { id: 'u' } as never,
 );

beforeEach(() => {
 published.length = 0;
 priorityQueue.isColdStart = false;
});

test('an event that somebody receives is delivered', async () => {
 assert.equal(await send(async () => 3), EventOutcome.Delivered);
 assert.deepEqual(published, ['USER_UPDATE {"id":"u"}']);
});

test('an event without a listener is told apart', async () => {
 assert.equal(await send(async () => 0), EventOutcome.Nobody);
});

test('a failing publish is reported and does not throw', async () => {
 assert.equal(
  await send(async () => {
   throw new Error('connection lost');
  }),
  EventOutcome.Failed,
 );
});

test('nothing is published during a cold start', async () => {
 priorityQueue.isColdStart = true;

 assert.equal(await send(async () => 3), EventOutcome.Skipped);
 assert.deepEqual(published, []);
});
