import { ValidationPipe } from '@nestjs/common';
import { raw } from 'express';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors(process.env.DEMO_MODE === 'true'
    ? { origin: ['http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:4173', 'http://localhost:4173'] }
    : undefined);
  app.use('/guest-visits/:id/pdf', raw({ type: 'application/pdf', limit: '10mb' }));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000, process.env.DEMO_MODE === 'true' ? '127.0.0.1' : '0.0.0.0');
}

void bootstrap();
