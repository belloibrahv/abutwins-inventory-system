import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, PERMISSIONS_KEY } from '../decorators/auth.decorators';
import type { RoleName, PermissionKey } from '@abutwins/types';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<RoleName[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredPermissions = this.reflector.getAllAndOverride<PermissionKey[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles && !requiredPermissions) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user) {
      throw new ForbiddenException('User context missing from authenticated request.');
    }

    // Super Admin bypass
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Role check
    if (requiredRoles && !requiredRoles.includes(user.role)) {
      throw new ForbiddenException(`User with role "${user.role}" is not authorized for this resource.`);
    }

    // Permission check
    if (requiredPermissions && user.permissions) {
      const hasAllPermissions = requiredPermissions.every((perm) =>
        user.permissions.includes(perm) || user.permissions.includes('*')
      );
      if (!hasAllPermissions) {
        throw new ForbiddenException('Insufficient granular permissions to execute this operational action.');
      }
    }

    return true;
  }
}
