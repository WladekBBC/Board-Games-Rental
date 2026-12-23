const normalizeUrl = (value: string | undefined): string =>
  (value ?? "http://localhost:8080").trim().replace(/\/$/, "");

export const getApiUrl = (): string =>
  normalizeUrl(process.env.NEXT_PUBLIC_API_URL);

export const getWsUrl = (): string =>
  normalizeUrl(process.env.NEXT_PUBLIC_WS_URL);
