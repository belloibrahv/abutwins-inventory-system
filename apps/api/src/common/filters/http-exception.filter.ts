import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    const requestId = (request.headers['x-request-id'] as string) || `err-${Date.now()}`;

    const code =
      typeof exceptionResponse === 'object' && (exceptionResponse as any)?.code
        ? (exceptionResponse as any).code
        : status === 404
        ? 'NOT_FOUND'
        : status === 400
        ? 'BAD_REQUEST'
        : status === 403
        ? 'FORBIDDEN'
        : 'INTERNAL_SERVER_ERROR';

    const message =
      typeof exceptionResponse === 'object' && (exceptionResponse as any)?.message
        ? (exceptionResponse as any).message
        : exception instanceof Error
        ? exception.message
        : 'An unexpected operational error occurred.';

    response.status(status).json({
      error: {
        code,
        message,
        requestId,
      },
    });
  }
}
