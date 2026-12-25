import { mock } from 'bun:test';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const day = 86_400;
const expiry = new Map<string, number>();
let now = 0;

const commands: Record<string, (field: string, seconds: number) => number> = {
 hsetnx: (field) => {
  if ((expiry.get(field) ?? -1) > now) return 0;
  expiry.set(field, Infinity);
  return 1;
 },
 hexpire: (field, seconds) => {
  if (expiry.get(field) !== Infinity) return 0;
  expiry.set(field, now + seconds);
  return 1;
 },
};

mock.module('../../BaseClient/Bot/Cache.js', () => ({
 default: {
  execPipeline: async (build: (pipeline: object) => void) => {
   const results: number[] = [];
   build({
    call: (name: string, _hash: string, ...args: (string | number)[]) =>
     results.push(
      commands[name](String(name === 'hsetnx' ? args[0] : args.at(-1)), Number(args[0])),
     ),
   });
   return results;
  },
 },
}));

const { default: claimMembers } = await import('./claimMembers.js');

const claimAt = async (time: number): Promise<boolean> => {
 now = time;
 return claimMembers('g');
};

test('members are loaded again after half a week, however often the server reported before', async () => {
 assert.equal(await claimAt(0), true);
 assert.equal(await claimAt(day), false);
 assert.equal(await claimAt(2 * day), false);
 assert.equal(await claimAt(3.5 * day), true);
});
