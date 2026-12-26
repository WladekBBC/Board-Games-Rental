import { IGame } from "@/interfaces/game";

/** Field searched in the catalogue */
export type SearchType = "title" | "category";

/** Data of a new game (the API gives the id) */
export type NewGame = Omit<IGame, "id">;

/** Values provided by GamesContext */
export type GamesContextType = {
  games: IGame[];
  loading: boolean;
  searchQuery: string;
  searchType: SearchType;
  /** Games matching the current search */
  SearchedGames: IGame[];
  addGame: (game: NewGame) => Promise<void>;
  updateGame: (game: IGame) => Promise<void>;
  deleteGame: (id: number) => Promise<void>;
  setSearchType: (type: SearchType) => void;
  setSearchQuery: (query: string) => void;
};
