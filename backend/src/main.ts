import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Run onModuleDestroy (closes the DB pool) when Docker sends SIGTERM.
  app.enableShutdownHooks();
  // 0.0.0.0 so the app is reachable from outside its container.
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
await bootstrap();
