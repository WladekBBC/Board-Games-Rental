import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { QueryFailedError, Repository } from "typeorm";
import { GameService } from "./game.service";
import { Game } from "./entities/game.entity";
import { GamesGateway } from "./game.gateway";

describe("GameService", () => {
  let repo: {
    insert: jest.Mock;
    find: jest.Mock;
    findOne: jest.Mock;
    findOneBy: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  let gateway: { sendGameChanges: jest.Mock };
  let service: GameService;

  const newGame = {
    title: "Catan",
    description: "Trading game",
    category: "Strategy",
    imageUrl: "https://example.com/catan.png",
    amount: 2,
    quantity: 2,
  };

  beforeEach(() => {
    repo = {
      insert: jest.fn(),
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn(),
      findOneBy: jest.fn().mockResolvedValue({ id: 1, ...newGame }),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    gateway = { sendGameChanges: jest.fn() };
    service = new GameService(
      repo as unknown as Repository<Game>,
      gateway as unknown as GamesGateway,
    );
  });

  describe("findAll – search (WF-08)", () => {
    it("returns the whole catalogue without filters", async () => {
      await service.findAll();
      expect(repo.find).toHaveBeenCalledWith({
        where: {},
        order: { title: "ASC" },
      });
    });

    it("filters by title and category with LIKE", async () => {
      await service.findAll({ title: "cat", category: "Strat" });
      const where = (repo.find.mock.calls[0][0] as { where: Partial<Game> })
        .where as Record<string, { value: string; type: string }>;
      expect(where.title.type).toBe("like");
      expect(where.title.value).toBe("%cat%");
      expect(where.category.value).toBe("%Strat%");
    });

    it("escapes LIKE wildcards in user input", async () => {
      await service.findAll({ title: "100%_fun" });
      const where = (repo.find.mock.calls[0][0] as { where: Partial<Game> })
        .where as Record<string, { value: string }>;
      expect(where.title.value).toBe("%100\\%\\_fun%");
    });

    it("ignores blank filters", async () => {
      await service.findAll({ title: "   " });
      expect(repo.find).toHaveBeenCalledWith({
        where: {},
        order: { title: "ASC" },
      });
    });
  });

  describe("create (WF-04)", () => {
    it("maps a duplicate title to 409 Conflict", async () => {
      const error = new QueryFailedError("INSERT", [], new Error("dup"));
      (error as unknown as { driverError: { code: string } }).driverError = {
        code: "ER_DUP_ENTRY",
      };
      repo.insert.mockRejectedValue(error);

      await expect(service.create(newGame)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it("maps other database errors to 400", async () => {
      repo.insert.mockRejectedValue(new Error("db down"));
      await expect(service.create(newGame)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it("makes all copies available when quantity is not given", async () => {
      await service.create({ ...newGame, quantity: undefined });
      expect(repo.insert).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 2, quantity: 2 }),
      );
    });

    it("rejects more available copies than owned copies", async () => {
      await expect(
        service.create({ ...newGame, quantity: 3 }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.insert).not.toHaveBeenCalled();
    });
  });

  describe("update (WF-05)", () => {
    it("refuses to rename a game to a title used by another game", async () => {
      repo.findOne.mockResolvedValue({ id: 2, title: "Carcassonne" });
      await expect(
        service.update(1, { title: "Carcassonne" }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repo.update).not.toHaveBeenCalled();
    });

    it("updates the number of copies and broadcasts the new state", async () => {
      await service.update(1, { amount: 3, quantity: 1 });
      expect(repo.update).toHaveBeenCalledWith(1, { amount: 3, quantity: 1 });
      expect(gateway.sendGameChanges).toHaveBeenCalledTimes(1);
    });

    it("refuses to lower the number of copies below the available ones", async () => {
      await expect(service.update(1, { amount: 1 })).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(repo.update).not.toHaveBeenCalled();
    });

    it("returns 404 for a game that does not exist", async () => {
      repo.findOneBy.mockResolvedValue(null);
      await expect(service.update(9, { amount: 1 })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
