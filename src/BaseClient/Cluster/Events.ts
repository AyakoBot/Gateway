/* eslint-disable no-console */
import managers from './Manager.js';
import metrics, { ProcessChange } from './Metrics.js';

metrics.start();

managers.forEach(({ key, manager }) => {
 manager.setMaxListeners(2);

 manager.on('clusterCreate', (cluster) => {
  console.log(`[Cluster Manager - ${key}] Launched Cluster ${cluster.id + 1}`);

  cluster.setMaxListeners(4);

  cluster.on('spawn', () => metrics.processChanged(key, ProcessChange.Started));
  cluster.on('ready', () =>
   console.log(`[Cluster Manager - ${key}] Cluster ${cluster.id + 1} has moved into Ready-State`),
  );
  cluster.on('death', () => {
   console.log(`[Cluster Manager - ${key}] Cluster ${cluster.id + 1} has died`);
   metrics.processChanged(key, ProcessChange.Exited);
  });
  cluster.on('error', (err) => {
   console.log(
    `[Cluster Manager - ${key}] Cluster ${cluster.id + 1} has encountered an error\n> ${err.message}\n${
     err.stack
    }`,
    true,
   );
   metrics.processChanged(key, ProcessChange.Failed);
  });
 });

 if (process.argv.includes('--debug')) {
  manager.on('debug', (debug) => console.log(`[Cluster Manager - ${key}] Debug Message: ${debug}`));
 }
});
