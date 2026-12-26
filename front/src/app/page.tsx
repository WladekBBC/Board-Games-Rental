"use client";

import { useLang } from "@/contexts/LanguageContext";
import { useLoading } from "@/contexts/LoadingContext";
import GameList from "@/components/HomePage/GameList";
import HomeUserPanel from "@/components/HomePage/HomeUserPanel";
import { Spinner } from "@/components/Messages/Spinner";

/**
 * Home page: panel of the logged user and the public catalogue (WF-01)
 * @returns {JSX.Element} home page
 */
export default function Home() {
  const { language } = useLang();
  const { loading } = useLoading();

  if (loading) return <Spinner />;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">{language.appTitle}</h1>
      <HomeUserPanel />
      <GameList />
    </div>
  );
}
