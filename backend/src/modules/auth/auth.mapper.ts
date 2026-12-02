import type { TokenPair } from '@nestjs/authentication';
import { permissionsOf } from '../authorization/permissions.js';
import { toUserResponse } from '../users/users.mapper.js';
import type { AuthUser } from '../users/users.types.js';
import type { AuthUserResponse, TokenPairResponse } from './auth.schemas.js';

export const toAuthUserResponse = (user: AuthUser): AuthUserResponse => ({
  ...toUserResponse(user),
  permissions: [...permissionsOf(user.role)],
});

export const toTokenPairResponse = ({
  accessToken,
  expiresIn,
  refreshToken,
}: TokenPair): TokenPairResponse => ({
  tokenType: 'Bearer',
  accessToken,
  expiresIn,
  refreshToken,
});
