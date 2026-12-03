import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.schema.js';

export const API_PREFIX = 'api/v1';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Nhập từ tệp CSV (UC-22, UC-23) gửi nội dung tệp tới 1 MB: nới giới hạn body JSON mặc định 100 KB.
  app.useBodyParser('json', { limit: '2mb' });
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.setGlobalPrefix(API_PREFIX);
  // Bearer token qua header, không dùng cookie: chỉ cần liệt kê origin của frontend.
  app.enableCors({
    origin: config.get('CORS_ORIGINS'),
    allowedHeaders: ['Authorization', 'Content-Type'],
  });
  // Run onModuleDestroy (closes the DB pool) when Docker sends SIGTERM.
  app.enableShutdownHooks();

  const swaggerEnabled =
    config.get('SWAGGER_ENABLED') ?? config.get('NODE_ENV') !== 'production';
  if (swaggerEnabled) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('BlueMoon API')
        .setDescription(
          'API quản lý chung cư BlueMoon v1.0.\n\n' +
            'Thử nhanh: gọi `POST /auth/login` (vd `admin@bluemoon.vn` / `Admin@123`), copy `accessToken`, ' +
            'bấm **Authorize** rồi dán vào. Access token sống 15 phút; dùng `POST /auth/refresh` để lấy token mới.\n\n' +
            'Lỗi luôn có dạng `{ statusCode, code, message, errors? }`; frontend map theo `code`.',
        )
        .setVersion('1.0')
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup('docs', app, document, {
      jsonDocumentUrl: 'docs/json',
      swaggerOptions: { persistAuthorization: true },
    });
  }

  const port = config.get('PORT');
  // 0.0.0.0 so the app is reachable from outside its container.
  await app.listen(port, '0.0.0.0');
  Logger.log(
    `API: http://localhost:${port}/${API_PREFIX}${swaggerEnabled ? ` · Swagger: http://localhost:${port}/docs` : ''}`,
    'Bootstrap',
  );
}
await bootstrap();
