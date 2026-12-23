import { UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";
import { appEnv } from "src/config/env";
import { JwtPayload } from "src/types/jwt-payload";

/**
 * Reads the JWT from the Authorization header.
 * Both the raw token (sent by the client) and "Bearer <token>" are accepted.
 * @param header - value of the Authorization header
 * @returns token or undefined
 */
export const readToken = (header: string | undefined): string | undefined => {
  const value = header?.trim();
  if (!value) return undefined;
  return value.startsWith("Bearer ") ? value.slice(7).trim() : value;
};

/**
 * Verifies the token of a request and stores its payload in request.user
 * @param jwt - JWT service
 * @param request - HTTP request
 * @returns verified payload
 * @throws UnauthorizedException for a missing, invalid or expired token
 */
export const authenticateRequest = async (
  jwt: JwtService,
  request: Request,
): Promise<JwtPayload> => {
  const token = readToken(request.headers.authorization);
  if (!token) throw new UnauthorizedException();

  try {
    const payload = await jwt.verifyAsync<JwtPayload>(token, {
      secret: appEnv.jwtSecret,
    });
    request.user = payload;
    return payload;
  } catch {
    throw new UnauthorizedException();
  }
};
