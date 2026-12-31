import { botLabel, countFromZero, quietly, startPublishingMetrics } from '@ayako/utility';
import { collectDefaultMetrics, Counter, Gauge, Registry } from 'prom-client';

import managers from './Manager.js';
import { cacheDB } from './Redis.js';

export enum ProcessChange {
 Started = 'started',
 Exited = 'exited',
 Failed = 'failed',
}

enum ProcessState {
 Expected = 'expected',
 Running = 'running',
}

const prefix = 'ayako_gateway_manager_';
const registry = new Registry();
const registers = [registry];

const countChange = countFromZero(
 new Counter({
  name: `${prefix}process_changes_total`,
  help:
   'What happened to the processes of the bots since the Gateway started. started: launched. exited: ended, normally by a crash. failed: could not be started again. A bot is started again three times at most. After its fourth exit it stays offline until the whole Gateway is restarted.',
  labelNames: ['bot', 'change'],
  registers,
 }),
);

new Gauge({
 name: `${prefix}bot_processes`,
 help:
  'Processes of every bot. expected: how many it should have. running: how many are alive. A bot with fewer running than expected is offline, fully or in part.',
 labelNames: ['bot', 'state'],
 registers,
 collect() {
  managers.forEach(({ key, manager }) => {
   const running = [...manager.clusters.values()].filter(({ thread }) => thread).length;
   const bot = botLabel(key);

   this.set({ bot, state: ProcessState.Running }, running);
   this.set({ bot, state: ProcessState.Expected }, Math.max(manager.totalClusters, 1));
  });
 },
});

export default {
 start: () => {
  collectDefaultMetrics({ register: registry, prefix });
  startPublishingMetrics.call(cacheDB, 'gateway:manager', () => registry.metrics());
 },

 processChanged: quietly((key: string, change: ProcessChange) =>
  countChange({ bot: botLabel(key), change }),
 ),
};
