import { getCookie } from "@/app/actions";
import { getApiUrl } from "@/lib/env";

/** Response of POST /auth/login and POST /auth/register */
export interface IUserApi {
  token: string;
}

/** HTTP methods used by the client */
export enum Method {
  GET = "GET",
  POST = "POST",
  PATCH = "PATCH",
  DELETE = "DELETE",
}

/**
 * Sends a request to the REST API.
 * The JWT from the session cookie is added to the Authorization header.
 * @template T - type of the response body
 * @param {string} url - path of the endpoint, e.g. "games" or "/auth/users"
 * @param {Method} method - HTTP method
 * @param {string} [body] - JSON body
 * @param {Record<string, string>} [headers] - extra headers
 * @returns {Promise<T>} parsed response (undefined for 204 No Content)
 * @throws {Error} for a non-2xx status; the status is in error.cause
 */
export const request = async <T>(
  url: string,
  method: Method,
  body?: string,
  headers: Record<string, string> = {},
): Promise<T> => {
  const path = url.startsWith("/") ? url : `/${url}`;
  const token = (await getCookie("Authorization"))?.value;

  const response = await fetch(`${getApiUrl()}${path}`, {
    method,
    body,
    mode: "cors",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: token } : {}),
      ...headers,
    },
  });

  if (!response.ok) {
    throw new Error(response.statusText, { cause: response.status });
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
};
