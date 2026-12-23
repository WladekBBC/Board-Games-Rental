import { useAuth } from "@/contexts/AuthContext";
import { LogoutButton } from "./LogoutButton";

/**
 * E-mail of the logged user with the logout button (desktop bar)
 * @returns {JSX.Element} user area
 */
export const UserButton = () => {
  const { user } = useAuth();

  return (
    <span className="flex items-center gap-4 text-sm text-gray-700 dark:text-gray-300">
      {user?.email}
      <LogoutButton />
    </span>
  );
};
