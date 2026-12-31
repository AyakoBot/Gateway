import { jest, spyOn } from 'bun:test';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import type { RedisWrapperInterface } from '@ayako/utility';

import watchRedis from './watchRedis.js';

const exit = spyOn(process, 'exit').mockImplementation(() => undefined as never);
const settle = async () => {
 for (let turn = 0; turn < 10; turn++) await null;
};
const redisAnswering = (answers: boolean[]) =>
 ({
  call: async () => {
   if (!answers.shift()) throw new Error('Redis PING timed out after 5000ms');
  },
 }) as unknown as RedisWrapperInterface;

before(() => jest.useFakeTimers());
after(() => {
 jest.useRealTimers();
 exit.mockRestore();
});

test('the Gateway restarts when Redis stops answering, because its cache is empty afterwards', async () => {
 await watchRedis.call(redisAnswering([true, true, false]));
 jest.advanceTimersByTime(5_000);
 await settle();
 assert.equal(exit.mock.calls.length, 0);

 jest.advanceTimersByTime(5_000);
 await settle();
 assert.deepEqual(exit.mock.calls, [[1]]);
});
