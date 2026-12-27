import { JwtService } from "@nestjs/jwt";
import { Repository } from "typeorm";
import { RentalGateway, STAFF_ROOM, userRoom } from "./rental.gateway";
import { Rental } from "./entities/rental.entity";
import { QueueEntry } from "./entities/queue-entry.entity";
import { Game } from "src/game/entities/game.entity";
import { User } from "src/user/entities/user.entity";
import { GamesGateway } from "src/game/game.gateway";
import { Perms } from "src/enums/permissions.enum";
import { JwtPayload } from "src/types/jwt-payload";
import { appEnv } from "src/config/env";

type Emitted = { event: string; payload: unknown };

/** Minimal fake of a socket.io client socket */
const fakeSocket = (user?: JwtPayload, token?: string) => {
  const emitted: Emitted[] = [];
  const rooms: string[] = [];
  const socket = {
    data: { user },
    handshake: { auth: { token }, headers: {} },
    emit: jest.fn((event: string, payload: unknown) =>
      emitted.push({ event, payload }),
    ),
    join: jest.fn((room: string) => rooms.push(room)),
    disconnect: jest.fn(),
  };
  return { socket, emitted, rooms };
};

const lastStatus = (emitted: Emitted[], event: string) =>
  [...emitted].reverse().find((e) => e.event === event)?.payload as {
    status: number;
    message?: string;
    position?: number;
  };

const staff: JwtPayload = {
  id: 10,
  email: "rwss@uwm.edu.pl",
  permissions: Perms.R,
};
const admin: JwtPayload = {
  id: 11,
  email: "admin@uwm.edu.pl",
  permissions: Perms.A,
};
const student: JwtPayload = {
  id: 20,
  email: "s@uwm.edu.pl",
  permissions: Perms.U,
};

describe("RentalGateway", () => {
  let gateway: RentalGateway;
  let rentalRepo: Record<string, jest.Mock>;
  let queueRepo: Record<string, jest.Mock>;
  let gameRepo: Record<string, jest.Mock>;
  let userRepo: Record<string, jest.Mock>;
  let gamesGateway: { sendGameChanges: jest.Mock };
  let roomEmits: { room: string; event: string; payload: unknown }[];
  const jwtService = new JwtService({ secret: appEnv.jwtSecret });

  const game: Game = {
    id: 1,
    title: "Catan",
    description: "",
    category: "Strategy",
    imageUrl: "https://example.com/c.png",
    amount: 2,
    quantity: 1,
    ages: "10+",
    time: "60",
    players: "3-4",
  };

  beforeEach(() => {
    rentalRepo = {
      findOneBy: jest.fn(),
      save: jest.fn((r: Partial<Rental>) => ({ id: 100, ...r })),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      delete: jest.fn(),
    };
    queueRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      findOneBy: jest.fn().mockResolvedValue(null),
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn((e: unknown) => e),
      save: jest.fn(),
      delete: jest.fn(),
    };
    gameRepo = {
      findOneBy: jest.fn().mockResolvedValue({ ...game }),
      findOneByOrFail: jest.fn(),
      decrement: jest.fn().mockResolvedValue({ affected: 1 }),
      increment: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    userRepo = { findOneBy: jest.fn() };
    gamesGateway = { sendGameChanges: jest.fn() };

    gateway = new RentalGateway(
      rentalRepo as unknown as Repository<Rental>,
      queueRepo as unknown as Repository<QueueEntry>,
      gameRepo as unknown as Repository<Game>,
      userRepo as unknown as Repository<User>,
      gamesGateway as unknown as GamesGateway,
      jwtService,
    );
    roomEmits = [];
    gateway.server = {
      to: (room: string) => ({
        emit: (event: string, payload: unknown) =>
          roomEmits.push({ room, event, payload }),
      }),
    } as unknown as RentalGateway["server"];
  });

  describe("handleConnection", () => {
    it("disconnects a socket without a token", async () => {
      const { socket } = fakeSocket();
      await gateway.handleConnection(socket as never);
      expect(socket.disconnect).toHaveBeenCalled();
    });

    it("joins the private room and the staff room for RWSS", async () => {
      const token = jwtService.sign(staff);
      const { socket, rooms } = fakeSocket(undefined, token);
      await gateway.handleConnection(socket as never);
      expect(rooms).toEqual([userRoom(staff.id), STAFF_ROOM]);
      expect(socket.data.user).toMatchObject({ id: staff.id });
    });

    it("does not put a regular user into the staff room", async () => {
      const token = jwtService.sign(student);
      const { socket, rooms } = fakeSocket(undefined, token);
      await gateway.handleConnection(socket as never);
      expect(rooms).toEqual([userRoom(student.id)]);
    });
  });

  describe("authorization of rental operations (WF-07, WF-09)", () => {
    it("refuses 'add' for a regular user with 403", async () => {
      const { socket, emitted } = fakeSocket(student);
      await gateway.addRental(
        { index: "123456", rentedAt: new Date(), game: { id: 1 } },
        socket as never,
      );
      expect(lastStatus(emitted, "addStatus").status).toBe(403);
      expect(gameRepo.decrement).not.toHaveBeenCalled();
    });

    it("refuses 'return' for a regular user with 403", async () => {
      const { socket, emitted } = fakeSocket(student);
      await gateway.returnRental(5, socket as never);
      expect(lastStatus(emitted, "returnStatus").status).toBe(403);
    });

    it("refuses 'delete' for RWSS – only Admin can delete a rental", async () => {
      const { socket, emitted } = fakeSocket(staff);
      await gateway.removeRental(5, socket as never);
      expect(lastStatus(emitted, "deleteStatus").status).toBe(403);
      expect(rentalRepo.delete).not.toHaveBeenCalled();
    });

    it("allows Admin to delete a returned rental without changing the stock", async () => {
      rentalRepo.findOneBy.mockResolvedValue({
        id: 5,
        returnedAt: new Date(),
        game,
      });
      rentalRepo.delete.mockResolvedValue({ affected: 1 });
      const { socket, emitted } = fakeSocket(admin);

      await gateway.removeRental(5, socket as never);

      expect(lastStatus(emitted, "deleteStatus").status).toBe(200);
      expect(roomEmits).toContainEqual({
        room: STAFF_ROOM,
        event: "rentalDeleted",
        payload: 5,
      });
      expect(gameRepo.increment).not.toHaveBeenCalled();
    });

    it("gives the copy back when Admin deletes an open rental", async () => {
      rentalRepo.findOneBy.mockResolvedValue({ id: 6, returnedAt: null, game });
      rentalRepo.delete.mockResolvedValue({ affected: 1 });
      gameRepo.findOneByOrFail.mockResolvedValue({ ...game, quantity: 2 });
      const { socket, emitted } = fakeSocket(admin);

      await gateway.removeRental(6, socket as never);

      expect(lastStatus(emitted, "deleteStatus").status).toBe(200);
      expect(gameRepo.increment).toHaveBeenCalledWith({ id: 1 }, "quantity", 1);
      expect(gamesGateway.sendGameChanges).toHaveBeenCalledWith(
        expect.objectContaining({ quantity: 2 }),
      );
    });

    it("returns 404 when the rental does not exist", async () => {
      rentalRepo.findOneBy.mockResolvedValue(null);
      const { socket, emitted } = fakeSocket(admin);

      await gateway.removeRental(99, socket as never);

      expect(lastStatus(emitted, "deleteStatus").status).toBe(404);
      expect(rentalRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe("addRental", () => {
    it("decrements the stock atomically and broadcasts to staff only", async () => {
      gameRepo.findOneByOrFail.mockResolvedValue({ ...game, quantity: 0 });
      const { socket, emitted } = fakeSocket(staff);

      await gateway.addRental(
        { index: "123456", rentedAt: new Date(), game: { id: 1 } },
        socket as never,
      );

      expect(lastStatus(emitted, "addStatus").status).toBe(200);
      expect(gameRepo.decrement).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1 }),
        "quantity",
        1,
      );
      expect(gamesGateway.sendGameChanges).toHaveBeenCalledWith(
        expect.objectContaining({ quantity: 0 }),
      );
      expect(roomEmits.map((e) => [e.room, e.event])).toEqual([
        [STAFF_ROOM, "rentalCreated"],
      ]);
    });

    it("returns 409 when no copy is available", async () => {
      gameRepo.findOneBy.mockResolvedValue({ ...game, quantity: 0 });
      const { socket, emitted } = fakeSocket(staff);
      await gateway.addRental(
        { index: "123456", rentedAt: new Date(), game: { id: 1 } },
        socket as never,
      );
      expect(lastStatus(emitted, "addStatus").status).toBe(409);
    });

    it("returns 409 when another request took the last copy first", async () => {
      gameRepo.decrement.mockResolvedValue({ affected: 0 });
      const { socket, emitted } = fakeSocket(staff);
      await gateway.addRental(
        { index: "123456", rentedAt: new Date(), game: { id: 1 } },
        socket as never,
      );
      expect(lastStatus(emitted, "addStatus").status).toBe(409);
      expect(rentalRepo.save).not.toHaveBeenCalled();
    });
  });

  describe("queue (WF-11)", () => {
    it("lets a regular user join the queue of an unavailable game", async () => {
      gameRepo.findOneBy.mockResolvedValue({ ...game, quantity: 0 });
      userRepo.findOneBy.mockResolvedValue({ id: student.id });
      queueRepo.find.mockResolvedValue([
        { user: { id: 99 } },
        { user: { id: student.id } },
      ]);
      const { socket, emitted } = fakeSocket(student);

      await gateway.joinQueue(1, socket as never);

      const status = lastStatus(emitted, "joinQueueStatus");
      expect(status.status).toBe(200);
      expect(status.position).toBe(2);
      expect(roomEmits).toContainEqual({
        room: userRoom(student.id),
        event: "queueJoined",
        payload: { position: 2, gameId: 1 },
      });
    });

    it("does not queue for a game that is available", async () => {
      userRepo.findOneBy.mockResolvedValue({ id: student.id });
      const { socket, emitted } = fakeSocket(student);
      await gateway.joinQueue(1, socket as never);
      expect(lastStatus(emitted, "joinQueueStatus").status).toBe(400);
      expect(queueRepo.save).not.toHaveBeenCalled();
    });

    it("refuses a socket that was not authenticated", async () => {
      const { socket, emitted } = fakeSocket(undefined);
      await gateway.joinQueue(1, socket as never);
      expect(lastStatus(emitted, "joinQueueStatus").status).toBe(401);
    });
  });

  describe("returnRental", () => {
    const openRental = {
      id: 5,
      index: "123456",
      returnedAt: null,
      game: { ...game, quantity: 0 },
    };

    it("closes the rental and restores one copy", async () => {
      rentalRepo.findOneBy.mockResolvedValue({ ...openRental });
      gameRepo.findOneByOrFail.mockResolvedValue({ ...game, quantity: 1 });
      const { socket, emitted } = fakeSocket(staff);

      await gateway.returnRental(5, socket as never);

      expect(lastStatus(emitted, "returnStatus").status).toBe(200);
      expect(rentalRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: 5 }),
        { returnedAt: expect.any(Date) as Date },
      );
      expect(gameRepo.increment).toHaveBeenCalledWith({ id: 1 }, "quantity", 1);
      expect(roomEmits.map((e) => e.event)).toEqual(["rentalStatusChanged"]);
    });

    it("rejects a second return of the same rental", async () => {
      rentalRepo.findOneBy.mockResolvedValue({
        ...openRental,
        returnedAt: new Date(),
      });
      const { socket, emitted } = fakeSocket(staff);
      await gateway.returnRental(5, socket as never);
      expect(lastStatus(emitted, "returnStatus").status).toBe(400);
      expect(gameRepo.increment).not.toHaveBeenCalled();
    });

    it("auto-rents the copy to the first user in the FIFO queue", async () => {
      rentalRepo.findOneBy.mockResolvedValue({ ...openRental });
      gameRepo.findOneByOrFail
        .mockResolvedValueOnce({ ...game, quantity: 1 })
        .mockResolvedValueOnce({ ...game, quantity: 0 });
      const first = { id: 7, user: { id: student.id, email: student.email } };
      queueRepo.findOne.mockResolvedValue(first);
      queueRepo.find.mockResolvedValue([{ id: 8, user: { id: 30 } }]);
      const { socket, emitted } = fakeSocket(staff);

      await gateway.returnRental(5, socket as never);

      expect(lastStatus(emitted, "returnStatus").status).toBe(200);
      expect(rentalRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ index: student.email, user: first.user }),
      );
      expect(queueRepo.delete).toHaveBeenCalledWith({ id: 7 });
      expect(roomEmits).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            room: userRoom(student.id),
            event: "autoRented",
          }),
          expect.objectContaining({ room: STAFF_ROOM, event: "rentalCreated" }),
          {
            room: userRoom(30),
            event: "queueUpdated",
            payload: { position: 1, gameId: 1 },
          },
        ]),
      );
    });
  });
});