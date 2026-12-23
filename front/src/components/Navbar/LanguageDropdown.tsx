import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { useLang } from "@/contexts/LanguageContext";
import { Language } from "@/lib/i18n/translations";

/** Languages of the interface with their labels */
const LANGUAGES: { code: Language; label: string }[] = [
  { code: "pl", label: "PL" },
  { code: "ua", label: "UA" },
  { code: "en", label: "EN" },
  { code: "ja", label: "日本語" },
];

/**
 * Language switch of the navigation bar.
 * Built on the Headless UI menu, so it works with the keyboard
 * and screen readers. The choice is remembered by LanguageContext.
 * @returns {JSX.Element} menu
 */
export const LanguageDropdown = () => {
  const { currentLang, setLanguage, language } = useLang();
  const current = LANGUAGES.find((l) => l.code === currentLang) ?? LANGUAGES[0];

  return (
    <Menu as="div" className="relative">
      <MenuButton
        aria-label={language.chooseLanguage}
        className="rounded-md p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
      >
        {current.label}
      </MenuButton>
      <MenuItems
        anchor="bottom end"
        className="z-50 mt-2 w-max overflow-hidden rounded-md bg-white text-gray-500 shadow-lg focus:outline-none dark:bg-gray-800 dark:text-gray-400"
      >
        {LANGUAGES.map(({ code, label }) => (
          <MenuItem key={code}>
            <button
              type="button"
              lang={code === "ua" ? "uk" : code}
              onClick={() => setLanguage(code)}
              className={`block w-full px-4 py-2 text-left data-[focus]:bg-gray-100 dark:data-[focus]:bg-gray-700 ${
                code === currentLang ? "font-semibold" : ""
              }`}
            >
              {label}
            </button>
          </MenuItem>
        ))}
      </MenuItems>
    </Menu>
  );
};
