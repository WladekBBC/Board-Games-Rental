import * as bcrypt from "bcrypt";
import { Repository } from "typeorm";
import { UserService } from "./user.service";
import { User } from "./entities/user.entity";
import { Perms } from "src/enums/permissions.enum";
import { appEnv } from "src/config/env";

describe("UserService (WF-10)", () => {
  let repo: {
    save: jest.Mock;
    findOneBy: jest.Mock;
    update: jest.Mock;
  };
  let service: UserService;

  beforeEach(() => {
    repo = {
      save: jest.fn(),
      findOneBy: jest.fn(),
      update: jest.fn(),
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
});
