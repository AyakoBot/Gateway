import type { Cache } from '@ayako/utility';
import type { GatewayDispatchEvents, GatewayDispatchPayload } from 'discord-api-types/gateway/v10';

import { EventOutcome } from './eventOutcome.js';
import { priorityQueue } from './PriorityQueue/index.js';

export default async function (
 this: Cache,
 type: GatewayDispatchEvents,
 data: GatewayDispatchPayload['d'],
): Promise<EventOutcome> {
 if (priorityQueue.isColdStart) {
  this.logger.debug(`[EventBus] Skipping event during cold start: ${type}`);
  return EventOutcome.Skipped;
 }

 this.logger.debug(`[EventBus] Emitting event: ${type}`);

 try {
  const receivers = await this.cachePub.publish(type, JSON.stringify(data));
  return receivers > 0 ? EventOutcome.Delivered : EventOutcome.Nobody;
 } catch (error) {
  // eslint-disable-next-line no-console
  console.error(`[EventBus] Publishing ${type} failed:`, error);
  return EventOutcome.Failed;
 }
}
