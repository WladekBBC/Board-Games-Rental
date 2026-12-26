"use client";

import { useGames } from "@/contexts/GamesContext";
import { useLang } from "@/contexts/LanguageContext";
import { SearchType } from "@/types/gameContext";
import { SingleGame } from "../Game/SingleGame";
import { SearchBar } from "../Helpers/SearchBar";
import { Spinner } from "../Messages/Spinner";

type GameListProps = {
  /** Show the edit and delete actions (Admin page /games) */
  actions?: boolean;
};

/**
 * Searchable catalogue of games (WF-01, WF-08), shown on the home page
 * and, with actions, on the Admin page. The search state lives in
 * GamesContext, so both pages use the same filter.
 * @param {GameListProps} props - list variant
 * @returns {JSX.Element} search bar and grid of game cards
 */
export default function GameList({ actions = false }: GameListProps) {
  const {
    SearchedGames,
    loading,
    searchQuery,
    setSearchQuery,
    searchType,
    setSearchType,
  } = useGames();
  const { language } = useLang();

  const placeholders: Record<SearchType, string> = {
    title: language.searchByTitle,
    category: language.searchByCategory,
  };

  return (
    <>
      <SearchBar
        options={[
          { value: "title", label: language.searchByTitle },
          { value: "category", label: language.searchByCategory },
        ]}
        value={searchQuery}
        onValueChange={setSearchQuery}
        selected={searchType}
        onSelectChange={(value) => setSearchType(value as SearchType)}
        placeholder={placeholders[searchType]}
        className="mb-4"
      />
      <h2 className="mb-6 text-2xl font-bold">{language.gameList}</h2>

      {loading ? (
        <Spinner full={false} />
      ) : SearchedGames.length === 0 ? (
        <p className="py-6 text-center text-gray-500 dark:text-gray-400">
          {language.noGames}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SearchedGames.map((game) => (
            <SingleGame key={game.id} game={game} actions={actions} />
          ))}
        </div>
      )}
    </>
  );
}
