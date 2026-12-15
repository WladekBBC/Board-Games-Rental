import {
  Injectable,
  BadRequestException,
  ConflictException,
} from "@nestjs/common";
import { CreateGameDto } from "./dto/create-game.dto";
import { UpdateGameDto } from "./dto/update-game.dto";
import { FindOptionsWhere, Like, Repository } from "typeorm";
import { Game } from "./entities/game.entity";
import { InjectRepository } from "@nestjs/typeorm";
import { QueryFailedError } from "typeorm";
import { SearchGameDto } from "./dto/search-game.dto";

/** Escapes LIKE wildcards so user input is matched literally */
const escapeLike = (value: string): string => value.replace(/[\\%_]/g, "\\$&");

@Injectable()
export class GameService {
  constructor(
    @InjectRepository(Game)
    private readonly gameRepo: Repository<Game>,
  ) {}
  create(createGameDto: CreateGameDto) {
    return this.gameRepo
      .insert(createGameDto)
      .catch((error: QueryFailedError) => {
        const driverError = (
          error as QueryFailedError & {
            driverError?: { code?: string };
          }
        ).driverError;
        if (
          driverError?.code === "ER_DUP_ENTRY" ||
          driverError?.code === "23505"
        ) {
          throw new ConflictException("Game already exists!");
        }
        throw new BadRequestException();
      });
  }

  /**
   * Returns the catalogue, optionally filtered (WF-08).
   * MySQL default collation makes LIKE case-insensitive.
   * @param search - optional title / category fragments
   * @returns list of games
   */
  findAll(search: SearchGameDto = {}) {
    const where: FindOptionsWhere<Game> = {};
    if (search.title?.trim())
      where.title = Like(`%${escapeLike(search.title.trim())}%`);
    if (search.category?.trim())
      where.category = Like(`%${escapeLike(search.category.trim())}%`);
    return this.gameRepo.find({ where, order: { title: "ASC" } });
  }

  findOne(id: number) {
    return this.gameRepo.findOneBy({ id });
  }

  async update(id: number, updateGameDto: UpdateGameDto) {
    // If title is being updated, check if it already exists (excluding current game)
    if (updateGameDto.title) {
      const existingGame = await this.gameRepo.findOne({
        where: { title: updateGameDto.title },
      });
      if (existingGame && existingGame.id !== id) {
        throw new ConflictException("Game with this title already exists!");
      }
    }

    return this.gameRepo.update(id, updateGameDto).catch(() => {
      throw new BadRequestException();
    });
  }

  remove(id: number) {
    return this.gameRepo.delete(id);
  }
}
