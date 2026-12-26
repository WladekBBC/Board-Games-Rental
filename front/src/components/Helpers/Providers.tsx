"use client";

import { ReactNode } from "react";
import { AuthProvider } from "@/contexts/AuthContext";
import { GamesProvider } from "@/contexts/GamesContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { LoadingProvider } from "@/contexts/LoadingContext";
import { MessageProvider } from "@/contexts/MessageContext";
import { RentalsProvider } from "@/contexts/RentalsContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { UsersProvider } from "@/contexts/UsersContext";

/**
 * All contexts of the application in one tree.
 * The order matters: a provider can use only the contexts above it,
 * e.g. RentalsProvider and UsersProvider need the token from AuthProvider,
 * and LoadingProvider waits for Auth, Games and Rentals.
 * @param {{children: ReactNode}} props - application pages
 * @returns {JSX.Element} provider tree
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <GamesProvider>
          <AuthProvider>
            <RentalsProvider>
              <UsersProvider>
                <LoadingProvider>
                  <MessageProvider>{children}</MessageProvider>
                </LoadingProvider>
              </UsersProvider>
            </RentalsProvider>
          </AuthProvider>
        </GamesProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
