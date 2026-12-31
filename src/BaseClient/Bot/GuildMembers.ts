import { scheduleJob } from 'node-schedule';

import listServers from '../../Util/listServers.js';
import { baseKey, currentBot } from '../Cluster/bots.js';

import redis from './Cache.js';
import { cache } from './Client.js';

const ENTRY_TTL = 7 * 24 * 60 * 60;

scheduleJob('guild-members', '0 */5 * * * *', async () => {
 if (!cache.members.size) return;

 await redis.execPipeline((pipeline) => {
  for (const id of cache.members.keys()) {
   pipeline.expire(`${redis.guilds.key(id)}:current`, ENTRY_TTL);
  }
  if (currentBot?.key === baseKey) listServers(pipeline, cache.members);
 });
});
