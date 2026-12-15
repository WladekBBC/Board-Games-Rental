import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from "@nestjs/common";
import { GameService } from "./game.service";
import { CreateGameDto } from "./dto/create-game.dto";
import { UpdateGameDto } from "./dto/update-game.dto";
import { SearchGameDto } from "./dto/search-game.dto";
import { Permission } from "src/decorators/permissions.decorator";
import { Perms } from "src/enums/permissions.enum";
import { AuthGuard } from "src/guards/auth.guard";

@Controller("games")
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  @Post("/")
  create(@Body() createGameDto: CreateGameDto) {
    return this.gameService.create(createGameDto);
  }

  /**
   * Public catalogue, optionally filtered by title or category (WF-01, WF-08)
   * @param search - optional title / category fragments
   * @returns list of games
   */
  @Get("/")
  findAll(@Query() search: SearchGameDto) {
    return this.gameService.findAll(search);
  }

  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  @Patch("/:id")
  update(@Param("id") id: number, @Body() updateGameDto: UpdateGameDto) {
    return this.gameService.update(id, updateGameDto);
  }

  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  @Delete("/:id")
  remove(@Param("id") id: number) {
    return this.gameService.remove(id);
  }
}
