import { Perms } from "./perms";

/**
 * Data stored in the JWT issued by the API (payload of the token).
 * The token never contains the password.
 */
export interface IUser {
  id: number;
  email: string;
  permissions: Perms;
  /** Issued at, seconds since epoch */
  iat: number;
  /** Expiration time, seconds since epoch */
  exp: number;
}
