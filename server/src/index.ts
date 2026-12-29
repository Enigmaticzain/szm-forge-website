import { createApp } from './app';
import { config } from './config';
import { log } from './lib/log';

const app = createApp();

const server = app.listen(config.apiPort, config.apiHost, () => {
  log.info('SZM Forge API listening', {
    host: config.apiHost,
    port: config.apiPort,
    paymentsEnabled: config.paymentsEnabled,
    subscriptionsEnabled: config.subscriptionsEnabled,
  });
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
