import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";
import { PERMS_KEY } from "src/decorators/permissions.decorator";
import { Perms } from "src/enums/permissions.enum";
import { authenticateRequest } from "./request-token";

/**
 * Global role check (WF-09), registered as APP_GUARD.
 * Endpoints without @Permission are public. For the others the token
 * must be valid (401) and its role must be on the list (403).
 */
@Injectable()
export class PermsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const allowed = this.reflector.getAllAndOverride<Perms[] | undefined>(
      PERMS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!allowed) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const user = await authenticateRequest(this.jwt, request);

    if (!allowed.includes(user.permissions)) throw new ForbiddenException();
    return true;
  }
}
