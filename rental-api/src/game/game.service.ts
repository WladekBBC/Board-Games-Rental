import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { FindOptionsWhere, Like, QueryFailedError, Repository } from "typeorm";
import { Game } from "./entities/game.entity";
import { CreateGameDto } from "./dto/create-game.dto";
import { UpdateGameDto } from "./dto/update-game.dto";
import { SearchGameDto } from "./dto/search-game.dto";
import { GamesGateway } from "./game.gateway";

/** Escapes LIKE wildcards so user input is matched literally */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, "\\$&");

/** Checks that a database error is a violation of a unique index */
const isDuplicateError = (error: unknown): boolean => {
  const code = (error as QueryFailedError & { driverError?: { code?: string } })
    ?.driverError?.code;
  return code === "ER_DUP_ENTRY" || code === "23505";
};

/**
 * Checks the stock invariant 0 <= quantity <= amount
 * @param amount - copies owned
 * @param quantity - copies available
 * @throws BadRequestException when the invariant is broken
 */
const assertStock = (amount: number, quantity: number): void => {
  if (quantity < 0 || quantity > amount) {
    throw new BadRequestException(
      "Available copies must be between 0 and the number of copies",
    );
  }
};

@Injectable()
export class GameService {
  constructor(
    @InjectRepository(Game)
    private readonly games: Repository<Game>,
    private readonly gamesGateway: GamesGateway,
  ) {}

  /**
   * Adds a game to the catalogue (WF-04).
   * Without an explicit quantity all copies are available.
   * @param data - data of the new game
   * @returns insert result with the id of the game
   */
  async create(data: CreateGameDto) {
    const quantity = data.quantity ?? data.amount;
    assertStock(data.amount, quantity);

    try {
      return await this.games.insert({ ...data, quantity });
    } catch (error) {
      if (isDuplicateError(error)) {
        throw new ConflictException("Game already exists!");
      }
      throw new BadRequestException();
    }
  }

  /**
   * Returns the catalogue, optionally filtered (WF-01, WF-08).
   * MySQL default collation makes LIKE case-insensitive.
   * @param search - optional title / category fragments
   * @returns list of games sorted by title
   */
  findAll(search: SearchGameDto = {}) {
    const where: FindOptionsWhere<Game> = {};
    if (search.title?.trim())
      where.title = Like(`%${escapeLike(search.title.trim())}%`);
    if (search.category?.trim())
      where.category = Like(`%${escapeLike(search.category.trim())}%`);
    return this.games.find({ where, order: { title: "ASC" } });
  }

  /**
   * Returns one game
   * @param id - id of the game
   * @returns game
   * @throws NotFoundException when the game does not exist
   */
  async findOne(id: number): Promise<Game> {
    const game = await this.games.findOneBy({ id });
    if (!game) throw new NotFoundException("Game not found");
    return game;
  }

  /**
   * Edits a game (WF-05), e.g. after a copy was lost or destroyed.
   * The new state is broadcast to all clients.
   * @param id - id of the game
   * @param changes - changed fields
   * @returns game after the change
   */
  async update(id: number, changes: UpdateGameDto): Promise<Game> {
    const current = await this.findOne(id);

    if (changes.title && changes.title !== current.title) {
      const sameTitle = await this.games.findOne({
        where: { title: changes.title },
      });
      if (sameTitle && sameTitle.id !== id) {
        throw new ConflictException("Game with this title already exists!");
      }
    }

    assertStock(
      changes.amount ?? current.amount,
      changes.quantity ?? current.quantity,
    );

    try {
      await this.games.update(id, changes);
    } catch (error) {
      if (isDuplicateError(error)) {
        throw new ConflictException("Game with this title already exists!");
      }
      throw new BadRequestException();
    }

    const updated = await this.findOne(id);
    this.gamesGateway.sendGameChanges(updated);
    return updated;
  }

  /**
   * Deletes a game together with its rentals and queue (CASCADE, WF-06)
   * @param id - id of the game
   * @returns id of the deleted game
   */
  async remove(id: number): Promise<{ id: number }> {
    const result = await this.games.delete(id);
    if (!result.affected) throw new NotFoundException("Game not found");
    return { id };
  }
}
