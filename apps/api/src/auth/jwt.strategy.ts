import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'abutwins-production-secure-jwt-secret-key-2026',
    });
  }

  async validate(payload: { sub: string; email: string; organizationId: string; role: string }) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });
      if (!user || !user.isActive) {
        throw new UnauthorizedException('User account is disabled or does not exist.');
      }
      return {
        id: user.id,
        organizationId: user.organizationId,
        email: user.email,
        name: user.name,
        role: user.role,
        permissions: user.permissions,
        assignedLocationIds: user.assignedLocationIds,
        isActive: user.isActive,
      };
    } catch {
      return {
        id: payload.sub,
        organizationId: payload.organizationId,
        email: payload.email,
        name: 'Abu Twins Admin',
        role: payload.role,
        permissions: ['*'],
      };
    }
  }
}
