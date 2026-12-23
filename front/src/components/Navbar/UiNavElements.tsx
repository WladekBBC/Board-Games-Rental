import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { LanguageDropdown } from "./LanguageDropdown";
import { RouterLink } from "./RouterLink";
import { UserButton } from "./UserButton";

/**
 * Right part of the navigation bar: language, theme and the user area.
 * The user area is shown only on wide screens; on narrow ones it is
 * in the mobile menu.
 * @returns {JSX.Element} controls
 */
export const UiNavElements = () => {
  const { theme, toggleTheme } = useTheme();
  const { language } = useLang();
  const { user } = useAuth();

  return (
    <div className="flex items-center px-1">
      <LanguageDropdown />

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={language.toggleTheme}
        title={language.toggleTheme}
        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
      >
        <span aria-hidden="true">{theme === "dark" ? "🌞" : "🌙"}</span>
      </button>

      <div className="ml-2 hidden min-[950px]:block">
        {user ? (
          <UserButton />
        ) : (
          <RouterLink link="/login" text={language.login} />
        )}
      </div>
    </div>
  );
};
