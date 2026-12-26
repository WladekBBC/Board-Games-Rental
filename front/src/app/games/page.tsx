"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { useLoading } from "@/contexts/LoadingContext";
import { Perms } from "@/interfaces/perms";
import { GameForm } from "@/components/Game/GameForm";
import GameList from "@/components/HomePage/GameList";
import { Spinner } from "@/components/Messages/Spinner";

/**
 * Catalogue management for Admin (WF-04 - WF-06): form for a new game
 * and the catalogue with edit and delete actions.
 * Other roles are redirected by the middleware.
 * @returns {JSX.Element} games page
 */
export default function GamesPage() {
  const { permissions } = useAuth();
  const { loading } = useLoading();
  const { language } = useLang();

  if (loading || permissions !== Perms.A) return <Spinner />;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">{language.manageGame}</h1>

      <section className="mb-8 rounded-lg bg-white p-6 shadow-md dark:bg-gray-800">
        <h2 className="mb-4 text-xl font-semibold">{language.addNewGame}</h2>
        <GameForm />
      </section>

      <GameList actions />
    </div>
  );
}
