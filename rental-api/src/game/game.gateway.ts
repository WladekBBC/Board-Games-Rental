import { WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server } from "socket.io";
import { Game } from "./entities/game.entity";
import { GamesEvents } from "src/types/gateway";
import { corsOption } from "src/cors";

/**
 * Public namespace /games. Every client, also a guest, receives the new
 * state of a game when its number of available copies changes.
 */
@WebSocketGateway({ namespace: "games", cors: corsOption })
export class GamesGateway {
  @WebSocketServer()
  private readonly server!: Server<Record<string, never>, GamesEvents>;

  /**
   * Broadcasts the current state of a game
   * @param game - game after the change
   */
  sendGameChanges(game: Game): void {
    this.server.emit("gameQuantityChange", game);
  }
}
