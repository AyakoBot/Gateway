/* eslint-disable no-console */
import { GatewayDispatchEvents, type GatewayDispatchPayload } from '@discordjs/core';

import isHiddenChannel from '../../../Util/isHiddenChannel.js';
import {
 currentBot,
 currentKey,
 dedupeEnabled,
 DedupeLens,
 defaultIntents,
 priorityOf,
 readsText,
} from '../../Cluster/bots.js';
import redis from '../Cache.js';

import dedupeKey from './dedupeKey.js';
import { DedupeVerdict } from './guildLeave.js';
import { addPresence, isShared, presenceOf, removePresence } from './presence.js';

export { DedupeVerdict } from './guildLeave.js';
export { startPresenceSync } from './presence.js';

const markerKey = (dk: string) => `gw:dedupe:${dk}`;
const windowMs = 10000;
const graceMs = 200;
const textlessGraceMs = 400;
const hiddenGraceMs = 2000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const contentEvents = new Set<GatewayDispatchEvents>([
 GatewayDispatchEvents.MessageCreate,
 GatewayDispatchEvents.MessageUpdate,
 GatewayDispatchEvents.MessageDelete,
]);

const onceEvents = new Set<GatewayDispatchEvents>([
 GatewayDispatchEvents.ChannelCreate,
 GatewayDispatchEvents.ChannelDelete,
]);

const seesTooLittle = (data: GatewayDispatchPayload): boolean =>
 onceEvents.has(data.t) && isHiddenChannel(data.d as { flags?: number });

const lacksText = (data: GatewayDispatchPayload): boolean =>
 contentEvents.has(data.t) && !readsText(currentBot?.intents ?? defaultIntents);

const graceFor = (data: GatewayDispatchPayload): number => {
 if (seesTooLittle(data)) return hiddenGraceMs;
 return lacksText(data) ? textlessGraceMs : graceMs;
};

const lensOf = (data: GatewayDispatchPayload): DedupeLens =>
 contentEvents.has(data.t) ? DedupeLens.Content : DedupeLens.Members;

const guildIdOf = (data: GatewayDispatchPayload): string | undefined => {
 // eslint-disable-next-line @typescript-eslint/naming-convention
 const d = data.d as { guild_id?: string; guild?: { id?: string } } | undefined;
 return d?.guild_id ?? d?.guild?.id;
};
export const maintainPresence = async (data: GatewayDispatchPayload): Promise<DedupeVerdict> => {
 if (!dedupeEnabled) return DedupeVerdict.Process;

 try {
  if (data.t === GatewayDispatchEvents.GuildCreate) {
   const { id } = data.d as { id?: string };
   if (id) await addPresence(id);
  } else if (data.t === GatewayDispatchEvents.GuildDelete) {
   const d = data.d as { id?: string; unavailable?: boolean };
   if (d.id && !d.unavailable) return await removePresence(d.id);
  }
 } catch (err) {
  console.error('[Dedupe] presence upkeep failed:', err);
  if (data.t === GatewayDispatchEvents.GuildDelete) return DedupeVerdict.Drop;
 }

 return DedupeVerdict.Process;
};

export const dedupe = async (data: GatewayDispatchPayload): Promise<DedupeVerdict> => {
 if (!dedupeEnabled) return DedupeVerdict.Process;

 const guildId = guildIdOf(data);
 if (!guildId) return DedupeVerdict.Process;
 if (!isShared(guildId)) return DedupeVerdict.Process;

 try {
  const dk = dedupeKey(data);
  if (!dk) return DedupeVerdict.Process;

  const lens = lensOf(data);
  const present = await presenceOf(guildId);
  const myPriority = priorityOf(currentKey, lens);
  const highest = present.reduce(
   (min, key) => Math.min(min, priorityOf(key, lens)),
   Number.MAX_SAFE_INTEGER,
  );

  if (myPriority <= highest && !seesTooLittle(data)) {
   await redis.cacheDb.set(markerKey(dk), currentKey, 'PX', windowMs);
   return DedupeVerdict.Process;
  }

  await wait(graceFor(data));
  const won = await redis.cacheDb.set(markerKey(dk), currentKey, 'PX', windowMs, 'NX');
  return won ? DedupeVerdict.Process : DedupeVerdict.Drop;
 } catch (err) {
  console.error('[Dedupe] gate error, failing open:', err);
  return DedupeVerdict.Process;
 }
};
