// Npie Connect is off unless the build explicitly enables it and supplies both values.
const buildEnv = (): Record<string, string | undefined> => {
  const env = typeof process !== "undefined" ? process.env : undefined;
  return env !== null && typeof env === "object" ? env : {};
};

const buildValue = (...names: string[]): string => {
  const env = buildEnv();
  for (const name of names) {
    const value = env[name]?.trim();
    if (value) return value;
  }
  return "";
};

export const CONNECT_ENABLED = buildValue("VITE_NPIE_CONNECT_ENABLED") === "1";
export const CLERK_PUBLISHABLE_KEY = buildValue(
  "VITE_CLERK_PUBLISHABLE_KEY",
  "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY",
);
export const CLERK_RELAY_JWT_TEMPLATE =
  buildValue("VITE_CLERK_JWT_TEMPLATE", "EXPO_PUBLIC_CLERK_JWT_TEMPLATE") || "t3-relay";
export const RELAY_URL = buildValue("VITE_T3CODE_RELAY_URL", "T3CODE_RELAY_URL");
