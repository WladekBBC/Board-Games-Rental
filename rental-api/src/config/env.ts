const readEnv = (key: string, fallback: string): string => {
  const value = process.env[key]?.trim();
  return value && value.length > 0 ? value : fallback;
};

const readIntEnv = (key: string, fallback: number): number => {
  const value = Number.parseInt(readEnv(key, `${fallback}`), 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const appEnv = {
  nodeEnv: readEnv("NODE_ENV", "development"),
  port: readIntEnv("PORT", 8080),
  jwtSecret: readEnv("JWT_SEC", "change-me-in-development"),
  jwtExpiresIn: readEnv("JWT_EXPIRES_IN", "30d"),
  dbHost: readEnv("DB_HOST", "localhost"),
  dbPort: readIntEnv("DB_PORT", 3306),
  dbUser: readEnv("DB_USER", "root"),
  dbPass: readEnv("DB_PASS", "root"),
  dbName: readEnv("DB_NAME", "rental"),
  dbSynchronize: readEnv("DB_SYNCHRONIZE", "true"),
  originHosts: readEnv(
    "ORIGIN_HOST",
    "http://localhost:3000,http://localhost,http://127.0.0.1:3000,http://127.0.0.1",
  ),
  adminEmail: readEnv("AD_EMAIL", ""),
  adminPassword: readEnv("AD_PASS", ""),
};

export const shouldSynchronizeDb = (): boolean =>
  appEnv.dbSynchronize === "true" ||
  (appEnv.dbSynchronize !== "false" && appEnv.nodeEnv !== "production");

export const getCorsOrigins = (): string | string[] | boolean => {
  const origin = appEnv.originHosts?.trim();

  if (!origin || origin === "*" || origin === "true") {
    return true;
  }

  return origin.includes(",")
    ? origin.split(",").map((value) => value.trim())
    : origin;
};
