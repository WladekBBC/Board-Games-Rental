import { Perms } from "@/interfaces/perms";
import { IUser } from "@/interfaces/user";

/** Values provided by AuthContext */
export type AuthContextType = {
  loading: boolean;
  user: LoggedUserType | null;
  JWT: string | null;
  permissions: Perms;
  register: (data: LoginDataType) => Promise<void>;
  signIn: (data: LoginDataType) => Promise<void>;
  signOut: () => Promise<void>;
};

/** Logged user, read from the token */
export type LoggedUserType = Pick<
  IUser,
  "id" | "email" | "exp" | "permissions"
>;

/** Data of the login and registration forms */
export type LoginDataType = {
  email: string;
  password: string;
};
