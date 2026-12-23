/**
 * Roles of the system, the same values as in the API (WF-09)
 */
export enum Perms {
  A = "Admin",
  R = "RWSS",
  U = "User",
}

/**
 * Converts a role name read from the token into the enum.
 * Unknown values fall back to the lowest role.
 * @param {string} value - role name
 * @returns {Perms} role
 */
export const toPerms = (value: string): Perms =>
  (Object.values(Perms) as string[]).includes(value)
    ? (value as Perms)
    : Perms.U;
