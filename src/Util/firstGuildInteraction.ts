import { getRandom } from '@ayako/utility';

import cache from '../BaseClient/Bot/Cache.js';
import { botId, cache as clientCache } from '../BaseClient/Bot/Client.js';
import { isShared } from '../BaseClient/Bot/Dedupe/presence.js';
import { currentBot, defaultIntents, listsMembers } from '../BaseClient/Cluster/bots.js';

import { priorityQueue } from './PriorityQueue/index.js';

const canListMembers = listsMembers(currentBot?.intents ?? defaultIntents);

const ownClaim = (guildId: string) => `${guildId}:${botId}`;

export const forgetGuildInteraction = (guildId: string) =>
 Promise.all([
  cache.cacheDb.hdel('guild-interacts', guildId, ownClaim(guildId)),
  cache.cacheDb.hdel('guild-members-requested', guildId),
 ]);

export default async (guildId: string) => {
 const claim = isShared(guildId) ? ownClaim(guildId) : guildId;
 const [isNew] = await cache.execPipeline<[number]>((pipeline) => {
  pipeline.call('hsetnx', 'guild-interacts', claim, '1');
  pipeline.call(
   'hexpire',
   'guild-interacts',
   getRandom(604800 / 2, 604800),
   'NX',
   'FIELDS',
   1,
   claim,
  );
 });
 if (!isNew) return false;

 const memberCount = clientCache.members.get(guildId) || 0;

 priorityQueue.enqueueGuildTasks(guildId, memberCount);
 if (canListMembers) await priorityQueue.enqueueMembers(guildId, memberCount);

 return true;
};
