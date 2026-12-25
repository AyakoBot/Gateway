import { GatewayDispatchEvents, type GatewayDispatchPayload } from 'discord-api-types/v10';

type Data = GatewayDispatchPayload['d'];

const dmEvents = new Set<GatewayDispatchEvents>([
 GatewayDispatchEvents.MessageCreate,
 GatewayDispatchEvents.MessageUpdate,
]);

export default (t: GatewayDispatchEvents, d: Data, botId: string) =>
 (dmEvents.has(t) && !(d as Record<string, unknown>).guild_id
  ? { ...d, recipientId: botId }
  : d) as Data & { recipientId?: string };
