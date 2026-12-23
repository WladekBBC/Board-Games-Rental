import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { GameService } from "./game.service";
import { CreateGameDto } from "./dto/create-game.dto";
import { UpdateGameDto } from "./dto/update-game.dto";
import { SearchGameDto } from "./dto/search-game.dto";
import { AuthGuard } from "src/guards/auth.guard";
import { Permission } from "src/decorators/permissions.decorator";
import { Perms } from "src/enums/permissions.enum";

/** Game catalogue: public reading, changes only for Admin */
@Controller("games")
export class GameController {
  constructor(private readonly games: GameService) {}

  /** Public catalogue, optionally filtered by title or category (WF-01, WF-08) */
  @Get()
  findAll(@Query() search: SearchGameDto) {
    return this.games.findAll(search);
  }

  /** Adds a game (WF-04) */
  @Post()
  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  create(@Body() data: CreateGameDto) {
    return this.games.create(data);
  }

  /** Edits a game (WF-05) */
  @Patch(":id")
  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() changes: UpdateGameDto,
  ) {
    return this.games.update(id, changes);
  }

  /** Deletes a game (WF-06) */
  @Delete(":id")
  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.games.remove(id);
  }
}
