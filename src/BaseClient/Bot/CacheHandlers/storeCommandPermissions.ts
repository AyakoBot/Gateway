import type { GatewayApplicationCommandPermissionsUpdateDispatchData } from 'discord-api-types/v10';

import redis from '../Cache.js';

export default async ({
 id,
 permissions,
 ...data
}: GatewayApplicationCommandPermissionsUpdateDispatchData): Promise<void> => {
 const kept = new Set(permissions.map((entry) => entry.id));
 const cached = await redis.commandPermissions.getAll(data.guild_id);
 const revoked = cached.filter((entry) => entry.command_id === id && !kept.has(entry.id));

 await Promise.all([
  ...revoked.map((entry) => redis.commandPermissions.del(id, entry.id)),
  ...permissions.map((entry) => redis.commandPermissions.set(entry, data.guild_id, id)),
 ]);
};
