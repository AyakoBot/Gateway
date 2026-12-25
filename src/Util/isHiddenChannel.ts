import { ChannelFlags } from 'discord-api-types/v10';

export default (channel: { flags?: number | null }): boolean =>
 ((channel.flags ?? 0) & ChannelFlags.ChannelObfuscated) !== 0;
