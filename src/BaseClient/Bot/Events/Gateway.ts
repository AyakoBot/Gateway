/* eslint-disable no-console */
import { WebSocketShardEvents } from '@discordjs/ws';
import { GatewayOpcodes } from 'discord-api-types/gateway/v10';

import cache from '../../../BaseClient/Bot/CacheHandlers/index.js';
import { gateway } from '../Client.js';
import guildLog from '../GuildLog/index.js';
import '../GuildMembers.js';
import Metrics, { ConnectionChange } from '../Metrics.js';

gateway.setMaxListeners(Object.keys(WebSocketShardEvents).length);

gateway.on(WebSocketShardEvents.Hello, (shardId) =>
 console.log(`[Hello from Discord | Shard ${shardId}]`),
);

gateway.on(WebSocketShardEvents.Ready, (_, shardId) =>
 Metrics.connectionChanged(ConnectionChange.Ready, shardId),
);

gateway.on(WebSocketShardEvents.Resumed, (shardId) => {
 console.log(`[Connection Resumed | Shard ${shardId}]`);
 Metrics.connectionChanged(ConnectionChange.Resumed, shardId);
});

gateway.on(WebSocketShardEvents.SocketError, (error, shardId) => {
 console.log(`[Socket Error | Shard ${shardId}]`, JSON.stringify(error));
 Metrics.connectionChanged(ConnectionChange.SocketFailed, shardId);
});

gateway.on(WebSocketShardEvents.Error, (error, shardId) => {
 console.log(`[Error | Shard ${shardId}]`, JSON.stringify(error));
 Metrics.connectionChanged(ConnectionChange.Failed, shardId);
});

gateway.on(WebSocketShardEvents.Closed, (code, shardId) => {
 console.log(`[Connection Closed | Shard ${shardId}] Code: ${code}`);
 Metrics.connectionChanged(ConnectionChange.Closed, shardId, code);
});

gateway.on(WebSocketShardEvents.Dispatch, (data, shardId) => {
 if (data.op !== GatewayOpcodes.Dispatch) {
  console.log(`[Non-Dispatch Payload | Shard ${shardId}]`, JSON.stringify(data));
  return;
 }

 guildLog(data, shardId);
 cache(data, shardId);
});

gateway.on(WebSocketShardEvents.Debug, (info, shardId) => {
 if (process.argv.includes('--debug')) console.log(`[Debug | Shard ${shardId}]`, info);
});

gateway.on(WebSocketShardEvents.HeartbeatComplete, (info, shardId) => {
 Metrics.heartbeat(info.latency, shardId);

 if (process.argv.includes('--debug')) {
  console.log(`[Heartbeat Completed | Shard ${shardId}] Latency: ${info.latency}ms`);
 }
});
