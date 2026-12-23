import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { PermsGuard } from "./perms.guard";
import { Perms } from "src/enums/permissions.enum";
import { appEnv } from "src/config/env";

describe("PermsGuard (WF-09)", () => {
  const jwtService = new JwtService({ secret: appEnv.jwtSecret });
  const reflector = new Reflector();
  const guard = new PermsGuard(reflector, jwtService);

  const contextFor = (
    required: Perms[] | undefined,
    authorization?: string,
  ) => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(required);
    const request: { headers: Record<string, string>; user?: unknown } = {
      headers: authorization ? { authorization } : {},
    };
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    return { context, request };
  };

  const tokenFor = (permissions: Perms) =>
    jwtService.sign({ id: 1, email: "x@uwm.edu.pl", permissions });

  it("lets through a public endpoint without @Permission metadata", async () => {
    const { context } = contextFor(undefined);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it("returns 401 when the token is missing", async () => {
    const { context } = contextFor([Perms.A]);
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it("returns 401 for a token signed with another secret", async () => {
    const forged = new JwtService({ secret: "other-secret" }).sign({
      id: 1,
      email: "x@uwm.edu.pl",
      permissions: Perms.A,
    });
    const { context } = contextFor([Perms.A], forged);
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it.each([
    [Perms.U, [Perms.A]],
    [Perms.R, [Perms.A]],
    [Perms.U, [Perms.R, Perms.A]],
  ])("returns 403 for role %s on endpoint for %j", async (role, required) => {
    const { context } = contextFor(required, tokenFor(role));
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it.each([
    [Perms.A, [Perms.A]],
    [Perms.R, [Perms.R, Perms.A]],
    [Perms.A, [Perms.R, Perms.A]],
  ])(
    "allows role %s on endpoint for %j and sets request.user",
    async (role, required) => {
      const { context, request } = contextFor(required, tokenFor(role));
      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(request.user).toMatchObject({ id: 1, permissions: role });
    },
  );
});
