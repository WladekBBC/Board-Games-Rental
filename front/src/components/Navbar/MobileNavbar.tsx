import { DisclosurePanel } from "@headlessui/react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { LogoutButton } from "./LogoutButton";
import { MobileRouterLink } from "./MobileRouterLink";
import { navItemsFor } from "./NavItems";

type MobileNavProps = {
  /** Closes the menu after a link was chosen */
  onLinkClick?: () => void;
};

/**
 * Drop-down menu of narrow screens (below 950 px).
 * Shows the same links as the desktop bar (navItems.ts).
 * @param {MobileNavProps} props - close handler
 * @returns {JSX.Element} menu panel
 */
export const MobileNav = ({ onLinkClick }: MobileNavProps) => {
  const { user, permissions } = useAuth();
  const { language } = useLang();

  return (
    <AnimatePresence>
      <DisclosurePanel className="min-[950px]:hidden">
        <motion.div
          initial={{ opacity: 0, scaleY: 0.8, height: 0 }}
          animate={{ opacity: 1, scaleY: 1, height: "auto" }}
          exit={{ opacity: 0, scaleY: 0.8, height: 0 }}
          transition={{ duration: 0.2 }}
          className="absolute left-0 z-10 mt-1 w-max min-w-full origin-top space-y-1 overflow-hidden rounded-md border border-gray-300 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800"
        >
          {user ? (
            <>
              {navItemsFor(permissions).map((item) => (
                <MobileRouterLink
                  key={item.href}
                  link={item.href}
                  text={language[item.label]}
                  onClick={onLinkClick}
                />
              ))}
              <div className="flex items-center border-t border-gray-700 px-3 pb-3 pt-4">
                <span className="mr-4 text-sm text-gray-700 dark:text-gray-300">
                  {user.email}
                </span>
                <LogoutButton />
              </div>
            </>
          ) : (
            <MobileRouterLink
              link="/login"
              text={language.login}
              onClick={onLinkClick}
            />
          )}
        </motion.div>
      </DisclosurePanel>
    </AnimatePresence>
  );
};
