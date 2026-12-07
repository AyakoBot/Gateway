import { scheduleJob } from 'node-schedule';

import { baseKey, currentBot } from '../Cluster/bots.js';

import redis from './Cache.js';
import { cache } from './Client.js';

const KEY = 'guild-members';
const TTL = 15 * 60;

scheduleJob('guild-members', '0 */5 * * * *', async () => {
 if (currentBot?.key !== baseKey || !cache.members.size) return;

 const ids = [...cache.members.keys()];
 await redis.execPipeline((pipeline) => {
  cache.members.forEach((count, id) => pipeline.hset(KEY, id, String(count)));
  pipeline.hexpire(KEY, TTL, 'FIELDS', ids.length, ...ids);
 });
});
