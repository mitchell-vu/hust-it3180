import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UserPolicy } from './users.policy.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [UsersController],
  providers: [UsersService, UsersRepository, UserPolicy],
  // Auth và Account cần đọc/ghi bảng users.
  exports: [UsersRepository],
})
export class UsersModule {}
