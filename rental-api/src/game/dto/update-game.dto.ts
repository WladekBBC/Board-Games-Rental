import { PartialType } from "@nestjs/mapped-types";
import { CreateGameDto } from "./create-game.dto";

/** Edit of a game: every field of CreateGameDto becomes optional (WF-05) */
export class UpdateGameDto extends PartialType(CreateGameDto) {}
