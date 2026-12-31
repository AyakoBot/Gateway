/* eslint-disable no-console */
import type { RedisWrapperInterface } from '@ayako/utility';

const checkEveryMs = 5_000;

const restartToRefillCache = (error: unknown) => {
 console.error(
  '[Cluster Manager] Redis does not answer, restarting to fill its cache:',
  String(error),
 );
 process.exit(1);
};

export default async function (this: RedisWrapperInterface): Promise<void> {
 const check = () => this.call('PING').catch(restartToRefillCache);

 await check();
 setInterval(check, checkEveryMs);
}
