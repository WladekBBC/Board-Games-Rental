import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";
import { authenticateRequest } from "./request-token";

/**
 * Lets through only requests with a valid JWT (any role).
 * The payload is available afterwards as request.user.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    await authenticateRequest(this.jwt, request);
    return true;
  }
}
