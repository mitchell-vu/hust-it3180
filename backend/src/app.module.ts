import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { createValidationPipe } from './common/validation/validation.js';
import { type Env, validateEnv } from './config/env.schema.js';
import { AccountModule } from './modules/account/account.module.js';
import { ApartmentsModule } from './modules/apartments/apartments.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { FeesModule } from './modules/fees/fees.module.js';
import { OnlinePaymentsModule } from './modules/online-payments/online-payments.module.js';
import { ImportsModule } from './modules/imports/imports.module.js';
import { NoticesModule } from './modules/notices/notices.module.js';
import { HouseholdsModule } from './modules/households/households.module.js';
import { ResidenceChangesModule } from './modules/residence-changes/residence-changes.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { ResidentsModule } from './modules/residents/residents.module.js';
import { VehiclesModule } from './modules/vehicles/vehicles.module.js';
import { StaysModule } from './modules/stays/stays.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    // Giới hạn chung theo IP; các route nhạy cảm (đăng nhập, quên mật khẩu) đặt chặt hơn bằng @Throttle().
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    // Thứ tự quan trọng: guard xác thực (đặt request.user) phải chạy trước guard phân quyền.
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_SECRET'),
          ttl: config.get('ACCESS_TOKEN_TTL'),
        },
        // "Ghi nhớ 30 ngày": family sống tối đa REFRESH_TOKEN_TTL dù xoay vòng bao nhiêu lần.
        // Không ghi nhớ: PrismaRefreshTokenStore rút còn 1 ngày.
        refreshToken: {
          ttl: config.get('REFRESH_TOKEN_TTL'),
          absoluteTtl: config.get('REFRESH_TOKEN_TTL'),
        },
      }),
    }),
    // Từ chối mặc định: route nào không khai báo @Can()/@Can.Anyone()/@Public() đều bị 403.
    AuthorizationModule.forRoot(),
    AuthModule,
    UsersModule,
    AccountModule,
    ApartmentsModule,
    HouseholdsModule,
    ResidentsModule,
    StaysModule,
    VehiclesModule,
    ResidenceChangesModule,
    FeesModule,
    NoticesModule,
    OnlinePaymentsModule,
    ImportsModule,
    ReportsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_PIPE, useFactory: createValidationPipe },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
