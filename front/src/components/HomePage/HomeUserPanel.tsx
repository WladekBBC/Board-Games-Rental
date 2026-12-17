"use client";

import { useGames } from "@/contexts/GamesContext";
import { useRentals } from "@/contexts/RentalsContext";
import { useLang } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import Link from "next/link";
import { Perms } from "@/interfaces/perms";

/**
 * Home page
 * @returns {React.ReactNode}
 */
export default function HomeUserPanel() {
  const { permissions, user, loading: authLoading } = useAuth();
  const { games } = useGames();
  const { rentals } = useRentals();
  const { language } = useLang();

  /**
   * Calculate available copies.
   * game.quantity is already decreased by the backend for every open rental,
   * so it is the number of copies available right now.
   **/
  const totalAvailableCopies = games.reduce(
    (total, game) => total + Math.max(0, game.quantity),
    0,
  );

  /**
   * Calculate active rentals
   * @param {Rental[]} rentals - List of rentals
   * @returns {Rental[]} List of active rentals
   **/
  const activeRentals = rentals.filter((rental) => !rental.returnedAt);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {permissions === Perms.A ? (
          <Link href="/games" className="block h-full">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow h-full flex flex-col">
              <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white">
                {language.games}
              </h2>
              <div className="text-gray-600 dark:text-gray-300 flex-grow">
                {language.totalGames}: {games.length}
                <br />
                {language.availableCopies}: {totalAvailableCopies}
              </div>
            </div>
          </Link>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 h-full flex flex-col">
            <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white">
              {language.games}
            </h2>
            <div className="text-gray-600 dark:text-gray-300 flex-grow">
              {language.totalGames}: {games.length}
              <br />
              {language.availableCopies}: {totalAvailableCopies}
            </div>
          </div>
        )}
        {[Perms.A, Perms.R].includes(permissions) ? (
          <Link href="/rentals" className="block h-full">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow h-full flex flex-col">
              <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white">
                {language.rentals}
              </h2>
              <div className="text-gray-600 dark:text-gray-300 flex-grow">
                {permissions == "Admin"
                  ? language.activeRentals
                  : language.yourActiveRentals}
              </div>
              <div className="text-sm text-blue-600 dark:text-blue-400">
                {activeRentals.length}
              </div>
            </div>
          </Link>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 h-full flex flex-col">
            <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white">
              {language.rentals}
            </h2>
            <div className="text-gray-600 dark:text-gray-300 flex-grow">
              {permissions == "Admin"
                ? language.activeRentals
                : language.yourActiveRentals}
            </div>
            <div className="text-sm text-blue-600 dark:text-blue-400">
              {activeRentals.length}
            </div>
          </div>
        )}
        {user &&
          (permissions === Perms.A ? (
            <Link href="/users" className="block h-full">
              <ProfileCard
                email={user.email}
                title={language.profile}
                hoverable
              />
            </Link>
          ) : (
            <ProfileCard email={user.email} title={language.profile} />
          ))}
      </div>
    </>
  );
}

/**
 * Card with the e-mail of the logged user
 * @param {string} email - e-mail of the user
 * @param {string} title - card title
 * @param {boolean} hoverable - whether the card is a link
 * @returns {React.ReactNode}
 */
function ProfileCard({
  email,
  title,
  hoverable = false,
}: {
  email: string;
  title: string;
  hoverable?: boolean;
}) {
  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 h-full flex flex-col ${hoverable ? "hover:shadow-lg transition-shadow" : ""}`}
    >
      <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white">
        {title}
      </h2>
      <div className="text-gray-600 dark:text-gray-300 flex-grow">{email}</div>
    </div>
  );
}
