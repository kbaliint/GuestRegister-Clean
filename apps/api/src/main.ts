import { ValidationPipe } from '@nestjs/common';
import { raw } from 'express';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  
const allowedOrigins = [
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  'http://127.0.0.1:4173',
  'http://localhost:4173',
  process.env.FRONTEND_URL,
].filter((origin): origin is string => Boolean(origin));

app.enableCors({
  origin: allowedOrigins,
});

  app.use('/guest-visits/:id/pdf', raw({ type: 'application/pdf', limit: '10mb' }));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}

void bootstrap();
