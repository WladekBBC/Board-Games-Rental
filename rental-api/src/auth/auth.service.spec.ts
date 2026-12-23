import { BadRequestException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { AuthService } from "./auth.service";
import { UserService } from "src/user/user.service";
import { Perms } from "src/enums/permissions.enum";
import { JwtPayload } from "src/types/jwt-payload";

describe("AuthService", () => {
  const jwtService = new JwtService({ secret: "test-secret" });
  let usersService: {
    findByEmail: jest.Mock;
    create: jest.Mock;
    hashPassword: jest.Mock;
  };
  let service: AuthService;

  beforeEach(() => {
    usersService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      hashPassword: jest.fn((password: string) => bcrypt.hash(password, 10)),
    };
    service = new AuthService(
      usersService as unknown as UserService,
      jwtService,
    );
  });

  describe("register (WF-03, WN-02)", () => {
    it("stores a salted bcrypt hash instead of the plain password", async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockImplementation((u: { email: string }) => ({
        id: 1,
        ...u,
        permissions: Perms.U,
      }));

      await service.register({ email: "a@uwm.edu.pl", password: "secret1" });

      const saved = usersService.create.mock.calls[0][0] as {
        password: string;
      };
      expect(saved.password).not.toBe("secret1");
      expect(saved.password).toMatch(/^\$2[aby]\$10\$/);
      expect(await bcrypt.compare("secret1", saved.password)).toBe(true);
    });

    it("gives every new account the lowest role (User)", async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue({
        id: 7,
        email: "a@uwm.edu.pl",
        permissions: Perms.U,
      });

      const { token } = await service.register({
        email: "a@uwm.edu.pl",
        password: "secret1",
      });

      const payload = jwtService.decode<JwtPayload>(token);
      expect(payload.permissions).toBe(Perms.U);
      expect(payload.id).toBe(7);
      expect(usersService.create.mock.calls[0][0]).not.toHaveProperty(
        "permissions",
      );
    });

    it("rejects an e-mail that is already registered", async () => {
      usersService.findByEmail.mockResolvedValue({ id: 1 });

      await expect(
        service.register({ email: "a@uwm.edu.pl", password: "secret1" }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(usersService.create).not.toHaveBeenCalled();
    });
  });

  describe("signIn (WF-02)", () => {
    it("returns a JWT with the user's permissions for valid credentials", async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 3,
        email: "rwss@uwm.edu.pl",
        password: await bcrypt.hash("secret1", 4),
        permissions: Perms.R,
      });

      const { token } = await service.signIn({
        email: "rwss@uwm.edu.pl",
        password: "secret1",
      });

      const payload = jwtService.decode<JwtPayload>(token);
      expect(payload).toMatchObject({
        id: 3,
        email: "rwss@uwm.edu.pl",
        permissions: Perms.R,
      });
      expect(payload.exp).toBeGreaterThan(payload.iat!);
    });

    it("rejects a wrong password", async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 3,
        email: "rwss@uwm.edu.pl",
        password: await bcrypt.hash("secret1", 4),
        permissions: Perms.R,
      });

      await expect(
        service.signIn({ email: "rwss@uwm.edu.pl", password: "wrong-pass" }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("rejects an unknown e-mail", async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(
        service.signIn({ email: "nobody@uwm.edu.pl", password: "secret1" }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
