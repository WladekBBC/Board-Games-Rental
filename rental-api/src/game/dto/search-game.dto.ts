import { IsOptional, IsString, MaxLength } from "class-validator";

/**
 * Query parameters of GET /games used to search the catalogue (WF-08)
 */
export class SearchGameDto {
  /** Part of the game title (case-insensitive) */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  title?: string;

  /** Part of the game category (case-insensitive) */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;
}
