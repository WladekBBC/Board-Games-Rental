import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";

/**
 * Logs the user out: removes the session cookie and opens the home page
 * @returns {JSX.Element} button
 */
export const LogoutButton = () => {
  const { signOut } = useAuth();
  const { language } = useLang();

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      className="text-sm text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 sm:ml-2"
    >
      {language.logout}
    </button>
  );
};
