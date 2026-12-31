import {
 GatewayDispatchEvents,
 type GatewayApplicationCommandPermissionsUpdateDispatchData,
 type GatewayDispatchPayload,
 type GatewayGuildSoundboardSoundsUpdateDispatchData,
 type GatewayInteractionCreateDispatchData,
 type GatewayPresenceUpdateDispatchData,
 type GatewayRateLimitedDispatchData,
 type GatewayReadyDispatchData,
 type GatewayResumedDispatch,
 type GatewayTypingStartDispatchData,
 type GatewayUserUpdateDispatchData,
 type GatewayWebhooksUpdateDispatchData,
} from '@discordjs/core';

import emit from '../../../Util/EventBus.js';
import { EventOutcome } from '../../../Util/eventOutcome.js';
import firstGuildInteraction from '../../../Util/firstGuildInteraction.js';
import { priorityQueue } from '../../../Util/PriorityQueue/index.js';
import tagRecipient from '../../../Util/tagRecipient.js';
import { dedupeEnabled } from '../../Cluster/bots.js';
import redis from '../Cache.js';
import { botId, cache } from '../Client.js';
import { dedupe, DedupeVerdict, maintainPresence } from '../Dedupe/index.js';
import ready from '../Events/ready.js';
import metrics from '../Metrics.js';

import AutoModeration from './AutoModeration.js';
import Channel from './Channel.js';
import Entitlements from './Entitlements.js';
import Guilds from './Guilds.js';
import Integration from './Integration.js';
import Invite from './Invite.js';
import Message from './Message.js';
import Stage from './Stage.js';
import { storeInteractionThread } from './storeChannel.js';
import storeCommandPermissions from './storeCommandPermissions.js';
import Subscription from './Subscription.js';
import Thread from './Thread.js';
import Voice from './Voice.js';

const isDuplicate = async (data: GatewayDispatchPayload): Promise<boolean> =>
 dedupeEnabled &&
 ((await maintainPresence(data)) === DedupeVerdict.Drop ||
  (await dedupe(data)) === DedupeVerdict.Drop);

const store = async (data: GatewayDispatchPayload, shardId: number): Promise<void> => {
 const handler = caches[data.t];
 if (!handler) return;

 await Promise.all(await handler(data.d as Parameters<typeof handler>[0], shardId, []));
};

const forgetLeft = (data: GatewayDispatchPayload): void => {
 if (data.t === GatewayDispatchEvents.GuildDelete && !data.d.unavailable) {
  cache.members.delete(data.d.id);
 }
};

const passOn = async (data: GatewayDispatchPayload, shardId: number): Promise<EventOutcome> => {
 forgetLeft(data);
 if (await isDuplicate(data)) return EventOutcome.Duplicate;

 const payload = tagRecipient(data.t, data.d, botId);

 try {
  await store(data, shardId);
 } catch (err) {
  // eslint-disable-next-line no-console
  console.error(`[CacheHandler] Error processing ${data.t}:`, err);
  return EventOutcome.Lost;
 }

 return emit.call(redis, data.t, payload);
};

export default async (data: GatewayDispatchPayload, shardId: number) => {
 const receivedAt = performance.now();
 const outcome = await passOn(data, shardId);

 metrics.eventHandled(data.t, outcome, (performance.now() - receivedAt) / 1000);
};

const caches: Record<
 GatewayDispatchEvents,
 (
  data: never,
  additionalData: number | undefined,
  promiseArray: Promise<unknown>[],
 ) => Promise<unknown>[] | Promise<Promise<unknown>[]>
> = {
 ...AutoModeration,
 ...Channel,
 ...Entitlements,
 ...Guilds,
 ...Integration,
 ...Invite,
 ...Message,
 ...Stage,
 ...Thread,
 ...Voice,
 ...Subscription,

 [GatewayDispatchEvents.ApplicationCommandPermissionsUpdate]: async (
  data: GatewayApplicationCommandPermissionsUpdateDispatchData,
  _: number | undefined,
  p: Promise<unknown>[] = [],
 ) => {
  if (data.guild_id) p.push(firstGuildInteraction(data.guild_id));

  p.push(storeCommandPermissions(data));

  return p;
 },

 [GatewayDispatchEvents.SoundboardSounds]: async (
  data: GatewayGuildSoundboardSoundsUpdateDispatchData,
  _: number | undefined,
  p: Promise<unknown>[] = [],
 ) => {
  p.push(firstGuildInteraction(data.guild_id));
  p.push(
   ...data.soundboard_sounds.map((sound) =>
    redis.soundboards.set({ ...sound, guild_id: data.guild_id || sound.guild_id }),
   ),
  );
  return p;
 },

 [GatewayDispatchEvents.InteractionCreate]: async (
  data: GatewayInteractionCreateDispatchData,
  _: number | undefined,
  p: Promise<unknown>[] = [],
 ) => {
  const guildId = data.guild?.id || data.guild_id;

  if (guildId) p.push(firstGuildInteraction(guildId));
  if (data.user) p.push(redis.users.set(data.user));
  if (data.member && guildId) {
   p.push(redis.members.set(data.member, guildId));
   p.push(redis.users.set(data.member.user));
  }

  if (data.message && guildId) {
   p.push(redis.messages.set(data.message, guildId));
  }

  if (data.channel && guildId) p.push(storeInteractionThread(data.channel, guildId));

  return p;
 },

 [GatewayDispatchEvents.UserUpdate]: (
  data: GatewayUserUpdateDispatchData,
  _: number | undefined,
  p: Promise<unknown>[] = [],
 ) => {
  p.push(redis.users.set(data));

  return p;
 },

 [GatewayDispatchEvents.WebhooksUpdate]: (
  data: GatewayWebhooksUpdateDispatchData,
  _: number | undefined,
  p: Promise<unknown>[] = [],
 ) => {
  const memberCount = cache.members.get(data.guild_id) || 0;
  priorityQueue.enqueueGuildTask(data.guild_id, memberCount, 'webhooks');

  return p;
 },

 [GatewayDispatchEvents.TypingStart]: async (
  data: GatewayTypingStartDispatchData,
  _: number | undefined,
  p: Promise<unknown>[] = [],
 ) => {
  if (!data.member || !data.guild_id) return p;
  p.push(firstGuildInteraction(data.guild_id));

  p.push(redis.members.set(data.member, data.guild_id));
  return p;
 },

 [GatewayDispatchEvents.Ready]: (
  data: GatewayReadyDispatchData,
  shardId: number | undefined,
  p: Promise<unknown>[] = [],
 ) => {
  p.push(ready(data, shardId ?? '?'));
  p.push(redis.users.set(data.user));

  return p;
 },

 [GatewayDispatchEvents.Resumed]: (
  _0: GatewayResumedDispatch['d'],
  _1: number | undefined,
  p: Promise<unknown>[] = [],
 ) => p,

 [GatewayDispatchEvents.PresenceUpdate]: (
  _0: GatewayPresenceUpdateDispatchData,
  _1: number | undefined,
  p: Promise<unknown>[] = [],
 ) => p,

 [GatewayDispatchEvents.RateLimited]: (
  data: GatewayRateLimitedDispatchData,
  shardId: number | undefined,
  p: Promise<unknown>[] = [],
 ) => {
  // eslint-disable-next-line no-console
  console.log(
   `[Shard ${shardId || '?'} Rate limited] ${data.retry_after}ms - ${data.opcode}: ${data.meta}`,
  );

  return p;
 },
};
