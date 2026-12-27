import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { RentalEvents } from "src/types/gateway";
import { Rental } from "./entities/rental.entity";
import { QueueEntry } from "./entities/queue-entry.entity";
import { JwtService } from "@nestjs/jwt";
import { GamesGateway } from "src/game/game.gateway";
import { IsNull, MoreThan, Repository } from "typeorm";
import { Game } from "src/game/entities/game.entity";
import { User } from "src/user/entities/user.entity";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateRentalDto } from "./dto/create-rental.dto";
import { corsOption } from "src/cors";
import { appEnv } from "src/config/env";
import { JwtPayload } from "src/types/jwt-payload";
import { Perms } from "src/enums/permissions.enum";

/** Room joined by every RWSS and Admin socket; receives rental broadcasts. */
export const STAFF_ROOM = "staff";

/** Roles allowed to create and return rentals (WF-07). */
export const RENTAL_STAFF: Perms[] = [Perms.R, Perms.A];

/** Roles allowed to delete a rental record. */
export const RENTAL_ADMIN: Perms[] = [Perms.A];

/** Data attached to an authenticated socket on connection */
interface SocketData {
  user?: JwtPayload;
}

/** Socket of the rentals namespace with typed socket.data */
type AuthSocket = Socket<any, any, any, SocketData>;

/**
 * Builds the name of the private room of a single user.
 * Every authenticated socket joins its own room on connection,
 * so queue notifications can be delivered to that user only.
 * @param userId - id of the user
 * @returns room name
 */
export const userRoom = (userId: number): string => `user:${userId}`;

@WebSocketGateway({ namespace: "rentals", cors: corsOption })
export class RentalGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server<any, RentalEvents>;

  constructor(
    @InjectRepository(Rental)
    private readonly rentalRepo: Repository<Rental>,

    @InjectRepository(QueueEntry)
    private readonly queueRepo: Repository<QueueEntry>,

    @InjectRepository(Game)
    private readonly gameRepo: Repository<Game>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    private gamesGateway: GamesGateway,

    private jwtService: JwtService,
  ) {}

  /**
   * Authenticates a new socket with the JWT sent in the handshake,
   * stores the payload in socket.data and joins the user's rooms.
   * Sockets without a valid token are disconnected.
   * @param socket - connecting socket
   */
  async handleConnection(@ConnectedSocket() socket: AuthSocket) {
    const token =
      (socket.handshake.auth?.token as string | undefined) ??
      socket.handshake.headers?.authorization;

    if (!token) {
      socket.disconnect();
      return;
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: appEnv.jwtSecret,
      });
      socket.data.user = payload;
      await socket.join(userRoom(payload.id));
      if (RENTAL_STAFF.includes(payload.permissions)) {
        await socket.join(STAFF_ROOM);
      }
    } catch {
      socket.disconnect();
    }
  }

  /**
   * Checks whether the socket belongs to a user with one of the given roles.
   * Emits 401/403 on the given status event when it does not.
   * @param client - socket that sent the event
   * @param allowed - roles allowed to perform the action
   * @param statusEvent - event used to report the refusal
   * @returns JWT payload of the user or null when access is denied
   */
  private authorize(
    client: AuthSocket,
    allowed: Perms[] | null,
    statusEvent: string,
  ): JwtPayload | null {
    const user = client.data?.user;

    if (!user) {
      client.emit(statusEvent, { status: 401, message: "Unauthorized" });
      return null;
    }

    if (allowed && !allowed.includes(user.permissions)) {
      client.emit(statusEvent, { status: 403, message: "Forbidden" });
      return null;
    }

    return user;
  }

  /**
   * Registers a new rental (RWSS, Admin)
   * @param createRentalDto - borrower identifier, date and game reference
   * @param client - socket of the staff member
   */
  @SubscribeMessage("add")
  async addRental(
    @MessageBody() createRentalDto: CreateRentalDto,
    @ConnectedSocket() client: AuthSocket,
  ) {
    if (!this.authorize(client, RENTAL_STAFF, "addStatus")) return;

    try {
      const game = await this.gameRepo.findOneBy({
        id: createRentalDto.game.id,
      });

      if (!game) {
        client.emit("addStatus", {
          status: 404,
          message: "Game not found",
        });
        return;
      }

      if (game.quantity <= 0) {
        // Game unavailable - inform client they can join queue
        client.emit("addStatus", {
          status: 409,
          message: "Game unavailable - can join queue",
          canJoinQueue: true,
          gameId: game.id,
        });
        return;
      }

      // Atomic decrement: protects against two staff members renting
      // the last copy at the same time
      const result = await this.gameRepo.decrement(
        { id: game.id, quantity: MoreThan(0) },
        "quantity",
        1,
      );
      if (!result.affected) {
        client.emit("addStatus", {
          status: 409,
          message: "Game unavailable - can join queue",
          canJoinQueue: true,
          gameId: game.id,
        });
        return;
      }

      const updatedGame = await this.gameRepo.findOneByOrFail({ id: game.id });
      const rental = await this.rentalRepo.save({
        ...createRentalDto,
        game: updatedGame,
      });

      this.gamesGateway.sendGameChanges(updatedGame);
      this.sendRentalCreated(rental);
      client.emit("addStatus", { status: 200, message: "ok" });
    } catch {
      client.emit("addStatus", {
        status: 500,
        message: "Failed to add rental",
      });
    }
  }

  /**
   * Returns position of the current user in the queue for a game
   * @param gameId - id of the game
   * @param client - socket of the user
   */
  @SubscribeMessage("getQueueStatus")
  async getQueueStatus(
    @MessageBody("gameId") gameId: number,
    @ConnectedSocket() client: AuthSocket,
  ) {
    const user = this.authorize(client, null, "queueStatus");
    if (!user) return;

    try {
      const position = await this.getQueuePosition(user.id, gameId);
      client.emit("queueStatus", {
        status: 200,
        inQueue: position > 0,
        ...(position > 0 ? { position } : {}),
        gameId,
      });
    } catch {
      client.emit("queueStatus", {
        status: 500,
        message: "Failed to get queue status",
      });
    }
  }

  /**
   * Adds the current user to the FIFO queue of an unavailable game (WF-11)
   * @param gameId - id of the game
   * @param client - socket of the user
   */
  @SubscribeMessage("joinQueue")
  async joinQueue(
    @MessageBody("gameId") gameId: number,
    @ConnectedSocket() client: AuthSocket,
  ) {
    const payload = this.authorize(client, null, "joinQueueStatus");
    if (!payload) return;

    try {
      const user = await this.userRepo.findOneBy({ id: payload.id });
      if (!user) {
        client.emit("joinQueueStatus", {
          status: 404,
          message: "User not found",
        });
        return;
      }

      const game = await this.gameRepo.findOneBy({ id: gameId });
      if (!game) {
        client.emit("joinQueueStatus", {
          status: 404,
          message: "Game not found",
        });
        return;
      }

      if (game.quantity > 0) {
        client.emit("joinQueueStatus", {
          status: 400,
          message: "Game is available - queue is not needed",
          gameId,
        });
        return;
      }

      // Check if already in queue
      const existing = await this.queueRepo.findOneBy({
        user: { id: user.id },
        game: { id: gameId },
      });

      if (existing) {
        client.emit("joinQueueStatus", {
          status: 409,
          message: "Already in queue for this game",
          position: await this.getQueuePosition(user.id, gameId),
          gameId,
        });
        return;
      }

      await this.queueRepo.save(this.queueRepo.create({ user, game }));
      const position = await this.getQueuePosition(user.id, gameId);

      client.emit("joinQueueStatus", {
        status: 200,
        message: "Joined queue",
        position,
        gameId,
      });

      // Notify every socket of this user (e.g. other tabs) of queue position
      this.server
        .to(userRoom(user.id))
        .emit("queueJoined", { position, gameId });
    } catch {
      client.emit("joinQueueStatus", {
        status: 500,
        message: "Failed to join queue",
      });
    }
  }

  /**
   * Removes the current user from the queue of a game
   * @param gameId - id of the game
   * @param client - socket of the user
   */
  @SubscribeMessage("leaveQueue")
  async leaveQueue(
    @MessageBody("gameId") gameId: number,
    @ConnectedSocket() client: AuthSocket,
  ) {
    const payload = this.authorize(client, null, "leaveQueueStatus");
    if (!payload) return;

    try {
      await this.queueRepo.delete({
        user: { id: payload.id },
        game: { id: gameId },
      });
      await this.notifyQueuePositions(gameId);

      client.emit("leaveQueueStatus", {
        status: 200,
        message: "Left queue",
      });
    } catch {
      client.emit("leaveQueueStatus", {
        status: 500,
        message: "Failed to leave queue",
      });
    }
  }

  /**
   * Marks a rental as returned with one click (RWSS, Admin).
   * When somebody waits in the queue, the returned copy is
   * automatically rented to the first user in the queue.
   * @param id - id of the rental
   * @param client - socket of the staff member
   */
  @SubscribeMessage("return")
  async returnRental(
    @MessageBody("id") id: number,
    @ConnectedSocket() client: AuthSocket,
  ) {
    if (!this.authorize(client, RENTAL_STAFF, "returnStatus")) return;

    try {
      const rental = await this.rentalRepo.findOneBy({ id });

      if (
        !rental ||
        rental.returnedAt ||
        rental.game.quantity >= rental.game.amount
      ) {
        client.emit("returnStatus", {
          status: 400,
          message: "Rental cannot be returned",
        });
        return;
      }

      const returnedAt = new Date();
      // Only a rental that is still open can be closed (protects double click)
      const closed = await this.rentalRepo.update(
        { id: rental.id, returnedAt: IsNull() },
        { returnedAt },
      );
      if (!closed.affected) {
        client.emit("returnStatus", {
          status: 400,
          message: "Rental cannot be returned",
        });
        return;
      }

      await this.gameRepo.increment({ id: rental.game.id }, "quantity", 1);
      const game = await this.gameRepo.findOneByOrFail({ id: rental.game.id });

      this.gamesGateway.sendGameChanges(game);
      this.sendRentalChanges({ ...rental, returnedAt });

      await this.rentToFirstInQueue(game);

      client.emit("returnStatus", { status: 200, message: "ok" });
    } catch {
      client.emit("returnStatus", {
        status: 500,
        message: "Failed to return rental",
      });
    }
  }

  /**
   * Deletes a rental created by mistake (Admin only).
   * Deleting a rental that is still open gives its copy back to the
   * catalogue, so the stock stays equal to the number of open rentals;
   * the copy then goes to the first user in the queue, as after a return.
   * @param id - id of the rental
   * @param client - socket of the admin
   */
  @SubscribeMessage("delete")
  async removeRental(
    @MessageBody("id") id: number,
    @ConnectedSocket() client: AuthSocket,
  ) {
    if (!this.authorize(client, RENTAL_ADMIN, "deleteStatus")) return;

    try {
      const rental = await this.rentalRepo.findOneBy({ id });
      if (!rental) {
        client.emit("deleteStatus", {
          status: 404,
          message: "Rental not found",
        });
        return;
      }

      const deleted = await this.rentalRepo.delete({ id });
      if (!deleted.affected) {
        client.emit("deleteStatus", {
          status: 404,
          message: "Rental not found",
        });
        return;
      }
      this.sendRentalDeleted(id);

      if (!rental.returnedAt) {
        await this.gameRepo.increment({ id: rental.game.id }, "quantity", 1);
        const game = await this.gameRepo.findOneByOrFail({
          id: rental.game.id,
        });
        this.gamesGateway.sendGameChanges(game);
        await this.rentToFirstInQueue(game);
      }

      client.emit("deleteStatus", { status: 200, message: "ok" });
    } catch {
      client.emit("deleteStatus", {
        status: 500,
        message: "Failed to delete rental",
      });
    }
  }

  /**
   * Rents a returned copy to the first user in the FIFO queue
   * and notifies that user and the remaining queue.
   * @param game - game with updated quantity after the return
   */
  private async rentToFirstInQueue(game: Game) {
    const nextInQueue = await this.queueRepo.findOne({
      where: { game: { id: game.id } },
      order: { createdAt: "ASC", id: "ASC" },
      relations: ["user", "game"],
    });

    if (!nextInQueue) return;

    const result = await this.gameRepo.decrement(
      { id: game.id, quantity: MoreThan(0) },
      "quantity",
      1,
    );
    if (!result.affected) return;
    const updatedGame = await this.gameRepo.findOneByOrFail({ id: game.id });

    const autoRental = await this.rentalRepo.save({
      index: nextInQueue.user.email, // Use user's email as index for auto-rentals
      rentedAt: new Date(),
      game: updatedGame,
      user: nextInQueue.user,
    });

    await this.queueRepo.delete({ id: nextInQueue.id });

    this.server
      .to(userRoom(nextInQueue.user.id))
      .emit("autoRented", autoRental);
    this.sendRentalCreated(autoRental);
    this.gamesGateway.sendGameChanges(updatedGame);

    await this.notifyQueuePositions(game.id);
  }

  /**
   * Sends the current queue position to every user waiting for a game
   * @param gameId - id of the game
   */
  private async notifyQueuePositions(gameId: number) {
    const entries = await this.getQueueEntries(gameId);
    entries.forEach((entry, index) => {
      this.server.to(userRoom(entry.user.id)).emit("queueUpdated", {
        position: index + 1,
        gameId,
      });
    });
  }

  sendRentalCreated(rental: Rental) {
    this.server.to(STAFF_ROOM).emit("rentalCreated", rental);
  }

  sendRentalChanges(rental: Rental) {
    this.server.to(STAFF_ROOM).emit("rentalStatusChanged", rental);
  }

  sendRentalDeleted(id: number) {
    this.server.to(STAFF_ROOM).emit("rentalDeleted", id);
  }

  private getQueueEntries(gameId: number): Promise<QueueEntry[]> {
    return this.queueRepo.find({
      where: { game: { id: gameId } },
      order: { createdAt: "ASC", id: "ASC" },
      relations: ["user"],
    });
  }

  private async getQueuePosition(
    userId: number,
    gameId: number,
  ): Promise<number> {
    const entries = await this.getQueueEntries(gameId);
    const index = entries.findIndex((e) => e.user.id === userId);
    return index >= 0 ? index + 1 : 0;
  }
}