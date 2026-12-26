"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { io } from "socket.io-client";
import { IGame } from "@/interfaces/game";
import { Method, request } from "@/interfaces/api";
import { GamesContextType, NewGame, SearchType } from "@/types/gameContext";
import { getWsUrl } from "@/lib/env";
import { filterGames } from "@/lib/utils/filterGames";

/** Response of POST /games (TypeORM InsertResult) */
interface InsertResult {
  identifiers: { id: number }[];
}

const GamesContext = createContext<GamesContextType | undefined>(undefined);

/**
 * Game catalogue (WF-01, WF-04 - WF-06, WF-08).
 * Loads the games from the API and keeps them up to date with the public
 * /games namespace: after every rental, return or edit the server sends
 * the new state of the game (gameQuantityChange).
 * @param {{children: ReactNode}} props - children
 * @returns {JSX.Element} provider
 */
export function GamesProvider({ children }: { children: ReactNode }) {
  const [games, setGames] = useState<IGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchType, setSearchType] = useState<SearchType>("title");
  const [searchQuery, setSearchQuery] = useState("");

  const loadGames = useCallback(async () => {
    setLoading(true);
    try {
      setGames(await request<IGame[]>("games", Method.GET));
    } catch (error) {
      console.error("Could not load the game catalogue", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const socket = io(`${getWsUrl()}/games`, {
      transports: ["websocket"],
      reconnectionDelay: 2500,
      reconnectionAttempts: 10,
    });

    // Loading on every (re)connection also catches changes missed offline
    const onConnect = () => void loadGames();
    const onChange = (game: IGame) =>
      setGames((prev) =>
        prev.some((g) => g.id === game.id)
          ? prev.map((g) => (g.id === game.id ? game : g))
          : [...prev, game],
      );

    socket.on("connect", onConnect);
    socket.on("gameQuantityChange", onChange);
    return () => {
      socket.off("connect", onConnect);
      socket.off("gameQuantityChange", onChange);
      socket.disconnect();
    };
  }, [loadGames]);

  const SearchedGames = useMemo(
    () => filterGames(games, searchQuery, searchType),
    [games, searchQuery, searchType],
  );

  const addGame = async (game: NewGame) => {
    const result = await request<InsertResult>(
      "games",
      Method.POST,
      JSON.stringify(game),
    );
    const id = result.identifiers[0]?.id;
    if (id) setGames((prev) => [...prev, { id, ...game }]);
    else await loadGames();
  };

  const updateGame = async ({ id, ...changes }: IGame) => {
    const updated = await request<IGame>(
      `games/${id}`,
      Method.PATCH,
      JSON.stringify(changes),
    );
    setGames((prev) => prev.map((g) => (g.id === id ? updated : g)));
  };

  const deleteGame = async (id: number) => {
    await request<void>(`games/${id}`, Method.DELETE);
    setGames((prev) => prev.filter((g) => g.id !== id));
  };

  return (
    <GamesContext.Provider
      value={{
        games,
        loading,
        addGame,
        updateGame,
        deleteGame,
        searchType,
        setSearchType,
        searchQuery,
        setSearchQuery,
        SearchedGames,
      }}
    >
      {children}
    </GamesContext.Provider>
  );
}

/**
 * Game catalogue of the application
 * @returns {GamesContextType} games and operations
 */
export function useGames(): GamesContextType {
  const context = useContext(GamesContext);
  if (!context) {
    throw new Error("useGames must be used within a GamesProvider");
  }
  return context;
}
