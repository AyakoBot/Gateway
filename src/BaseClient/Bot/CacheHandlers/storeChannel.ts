import type { RChannelTypes } from '@ayako/utility';
import type { APIGuildChannel, APIThreadChannel } from 'discord-api-types/v10';

import { AllThreadGuildChannelTypes } from '../../../Typings/Channel.js';
import isHiddenChannel from '../../../Util/isHiddenChannel.js';
import redis from '../Cache.js';
import { isShared } from '../Dedupe/presence.js';

export const mayNotReplace = (channel: { flags?: number | null }, guildId: string): boolean =>
 isHiddenChannel(channel) && isShared(guildId);

export default async (channel: APIGuildChannel<RChannelTypes>): Promise<boolean> => {
 if (mayNotReplace(channel, channel.guild_id ?? '') && (await redis.channels.get(channel.id))) {
  return false;
 }

 return redis.channels.set(channel);
};

export const storeInteractionThread = async (
 channel: { id: string; type: number },
 guildId: string,
): Promise<boolean> => {
 if (!AllThreadGuildChannelTypes.some((type) => type === channel.type)) return false;
 if (await redis.threads.get(channel.id)) return false;

 // eslint-disable-next-line @typescript-eslint/naming-convention
 return redis.threads.set({ ...(channel as APIThreadChannel), guild_id: guildId });
};
