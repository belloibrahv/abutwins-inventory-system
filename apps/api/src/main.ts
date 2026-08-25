import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Set API prefix
  app.setGlobalPrefix('api/v1');

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    })
  );

  // Global response transformer & exception filter
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  // CORS allowlist
  app.enableCors({
    origin: ['http://localhost:3000', 'https://app.abutwins.ng'],
    credentials: true,
  });

  // Swagger / OpenAPI documentation setup
  const config = new DocumentBuilder()
    .setTitle('Abu Twins Operations & Inventory API')
    .setDescription(
      'Authoritative backend for serialized device tracking, IMEI validation, warehouse transfers, RMA returns, repairs, and offline synchronization.'
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`Abu Twins API running on http://localhost:${port}/api/v1`);
  console.log(`Swagger OpenAPI docs available at http://localhost:${port}/api/docs`);
}
bootstrap();
