import { IGame } from "@/interfaces/game";
import { SearchType } from "@/types/gameContext";

/**
 * Filters the catalogue by a fragment of the title or the category (WF-08).
 * The comparison ignores letter case and surrounding spaces.
 * @param {IGame[]} games - catalogue
 * @param {string} query - text typed by the user
 * @param {SearchType} type - searched field
 * @returns {IGame[]} matching games in the original order
 */
export const filterGames = (
  games: IGame[],
  query: string,
  type: SearchType,
): IGame[] => {
  const term = query.trim().toLowerCase();
  if (!term) return games;
  return games.filter((game) => game[type].toLowerCase().includes(term));
};
