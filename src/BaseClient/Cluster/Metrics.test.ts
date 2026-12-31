import { jest, mock } from 'bun:test';
import assert from 'node:assert/strict';
import { before, test } from 'node:test';

const published = new Map<string, string>();
const startOrder: string[] = [];
const started = Promise.withResolvers<void>();
const manager = (totalClusters: number, threads: (object | null)[]) => ({
 totalClusters,
 clusters: new Map(threads.map((thread, id) => [id, { thread }])),
 setMaxListeners: () => undefined,
 on: (event: string) => startOrder.push(event),
});

mock.module('./Redis.js', () => ({
 cacheDB: {
  set: async (key: string, text: string) => published.set(key, text),
  sadd: async () => 1,
  call: async (command: string) => startOrder.push(command),
 },
}));
mock.module('./Manager.js', () => ({
 default: [
  { key: 'MAIN_TOKEN', manager: manager(2, [{}, {}]) },
  { key: 'TICKET_TOKEN', manager: manager(1, [null]) },
  { key: 'RP_TOKEN', manager: manager(-1, []) },
 ],
 spawnBots: () => startOrder.push('spawn'),
}));
mock.module('./Stats.js', () => {
 started.resolve();
 return {};
});

const { default: metrics, ProcessChange } = await import('./Metrics.js');

let text = '';
const value = (name: string, labels: string) =>
 text
  .split('\n')
  .find((line) => line.startsWith(`ayako_gateway_manager_${name}{${labels}`))
  ?.split(' ')
  .at(-1);

before(async () => {
 jest.useFakeTimers();
 await import('../../index.js');
 await started.promise;
 metrics.processChanged('TICKET_TOKEN', ProcessChange.Exited);
 jest.advanceTimersByTime(20_000);
 jest.useRealTimers();
 await new Promise((resolve) => setTimeout(resolve, 50));
 text = published.get('metrics:gateway:manager') ?? '';
});

test('the first process starts once everything listens to it and Redis answers', () => {
 const untilFirst = startOrder.slice(0, startOrder.indexOf('spawn') + 1);
 assert.deepEqual(untilFirst, [...Array(3).fill('clusterCreate'), 'PING', 'spawn']);
});

test('a bot that is down is visible next to the number of processes it should have', () => {
 assert.equal(value('bot_processes', 'bot="main",state="running"'), '2');
 assert.equal(value('bot_processes', 'bot="main",state="expected"'), '2');
 assert.equal(value('bot_processes', 'bot="ticket",state="running"'), '0');
 assert.equal(value('bot_processes', 'bot="ticket",state="expected"'), '1');
});

test('a bot that never started is expected all the same', () => {
 assert.equal(value('bot_processes', 'bot="rp",state="running"'), '0');
 assert.equal(value('bot_processes', 'bot="rp",state="expected"'), '1');
});

test('exits are counted per bot', () => {
 assert.equal(value('process_changes_total', 'bot="ticket",change="exited"'), '1');
});
