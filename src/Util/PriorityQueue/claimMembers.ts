import RedisCache from '../../BaseClient/Bot/Cache.js';

/**
 * How long a requested member list counts as fresh
 * Shorter than a claim in firstGuildInteraction, so every new claim loads the members again
 */
const MEMBERS_FRESH_SECONDS = 259200;

export default async (guildId: string): Promise<boolean> => {
 const [isNew] = await RedisCache.execPipeline<[number]>((pipeline) => {
  pipeline.call('hsetnx', 'guild-members-requested', guildId, '1');
  pipeline.call(
   'hexpire',
   'guild-members-requested',
   MEMBERS_FRESH_SECONDS,
   'NX',
   'FIELDS',
   1,
   guildId,
  );
 });

 return !!isNew;
};
