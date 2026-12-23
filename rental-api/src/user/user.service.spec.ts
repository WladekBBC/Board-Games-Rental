import { ConflictException, NotFoundException } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { Repository } from "typeorm";
import { UserService } from "./user.service";
import { User } from "./entities/user.entity";
import { Perms } from "src/enums/permissions.enum";
import { appEnv } from "src/config/env";

describe("UserService (WF-10)", () => {
  let repo: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    findOneBy: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  let service: UserService;

  beforeEach(() => {
    repo = {
      create: jest.fn((data: Partial<User>) => data),
      save: jest.fn(),
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue({
        id: 5,
        email: "user@uwm.edu.pl",
        permissions: Perms.U,
      }),
      findOneBy: jest.fn().mockResolvedValue(null),
      update: jest.fn(),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    service = new UserService(repo as unknown as Repository<User>);
  });

  it("hashes a password changed by the administrator", async () => {
    await service.update(5, { password: "newpass1" });
    const data = repo.update.mock.calls[0][1] as { password: string };
    expect(data.password).not.toBe("newpass1");
    expect(await bcrypt.compare("newpass1", data.password)).toBe(true);
  });

  it("changes the role without touching the password", async () => {
    await service.update(5, { permissions: Perms.R });
    expect(repo.update).toHaveBeenCalledWith(5, { permissions: Perms.R });
  });

  it("creates the bootstrap admin account only once", async () => {
    const original = { ...appEnv };
    appEnv.adminEmail = "admin@uwm.edu.pl";
    appEnv.adminPassword = "adminpass";

    repo.findOneBy.mockResolvedValueOnce(null);
    await service.createAdminIfNotExists();
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "admin@uwm.edu.pl",
        permissions: Perms.A,
      }),
    );

    repo.findOneBy.mockResolvedValueOnce({ id: 1 });
    await service.createAdminIfNotExists();
    expect(repo.save).toHaveBeenCalledTimes(1);

    Object.assign(appEnv, original);
  });

  it("never returns password hashes in the user list", async () => {
    await service.findAll();
    const options = repo.find.mock.calls[0][0] as { select: string[] };
    expect(options.select).toEqual(["id", "email", "permissions"]);
  });

  it("refuses an e-mail that belongs to another account", async () => {
    repo.findOneBy.mockResolvedValueOnce({ id: 8, email: "taken@uwm.edu.pl" });
    await expect(
      service.update(5, { email: "taken@uwm.edu.pl" }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it("returns 404 when deleting an account that does not exist", async () => {
    repo.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.remove(99)).rejects.toBeInstanceOf(NotFoundException);
  });
});
