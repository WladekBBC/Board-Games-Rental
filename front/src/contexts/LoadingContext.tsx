"use client";

import { createContext, ReactNode, useContext, useMemo } from "react";
import { useAuth } from "./AuthContext";
import { useGames } from "./GamesContext";
import { useRentals } from "./RentalsContext";

type LoadingContextType = { loading: boolean };

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

/**
 * Joins the loading states of the session, the catalogue and the rentals,
 * so a page can show one spinner until the data it needs is ready.
 * Rentals count only for a logged user, because a guest never loads them.
 * @param {{children: ReactNode}} props - children
 * @returns {JSX.Element} provider
 */
export function LoadingProvider({ children }: { children: ReactNode }) {
  const { loading: authLoading, JWT } = useAuth();
  const { loading: gamesLoading } = useGames();
  const { loading: rentalsLoading } = useRentals();

  const value = useMemo(
    () => ({
      loading: authLoading || gamesLoading || (rentalsLoading && !!JWT),
    }),
    [authLoading, gamesLoading, rentalsLoading, JWT],
  );

  return (
    <LoadingContext.Provider value={value}>{children}</LoadingContext.Provider>
  );
}

/**
 * Common loading state of the application
 * @returns {LoadingContextType} loading flag
 */
export function useLoading(): LoadingContextType {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error("useLoading must be used within a LoadingProvider");
  }
  return context;
}
