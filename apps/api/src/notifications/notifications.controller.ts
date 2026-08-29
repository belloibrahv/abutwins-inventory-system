import { Controller, Get, Post, Put, Param, Body, Query } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { ApiTags } from '@nestjs/swagger';
@ApiTags('notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}
  @Get(':userId') findForUser(@Param('userId') userId: string, @Query('org') org?: string, @Query('unread') unread?: string) { return this.notificationsService.findForUser(userId, org, unread === 'true'); }
  @Post() create(@Body() dto: any) { return this.notificationsService.create(dto); }
  @Put(':id/read') markRead(@Param('id') id: string) { return this.notificationsService.markRead(id); }
  @Put(':userId/read-all') markAllRead(@Param('userId') userId: string, @Query('org') org?: string) { return this.notificationsService.markAllRead(userId, org); }
}
