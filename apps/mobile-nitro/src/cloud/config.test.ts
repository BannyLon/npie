import { afterEach, describe, expect, it, vi } from "vite-plus/test";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("mobile-nitro Connect defaults", () => {
  it("stays disabled with empty account and relay values by default", async () => {
    vi.stubEnv("VITE_NPIE_CONNECT_ENABLED", "");
    vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
    vi.stubEnv("EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY", "");
    vi.stubEnv("VITE_T3CODE_RELAY_URL", "");
    vi.stubEnv("T3CODE_RELAY_URL", "");
    vi.resetModules();
    const config = await import("./config.ts");
    expect(config.CONNECT_ENABLED).toBe(false);
    expect(config.CLERK_PUBLISHABLE_KEY).toBe("");
    expect(config.RELAY_URL).toBe("");
    const { cloudStartDecision } = await import("./startup.ts");
    expect(cloudStartDecision([{ enabled: true, target: { _tag: "RelayConnectionTarget" } }])).toBe(
      "none",
    );
  });

  it("only enables Connect when the switch is on and both build values are present", async () => {
    vi.stubEnv("VITE_NPIE_CONNECT_ENABLED", "1");
    vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "pk_test_build_configured");
    vi.stubEnv("VITE_T3CODE_RELAY_URL", "https://relay.example.test");
    vi.resetModules();
    const config = await import("./config.ts");
    expect(config.CONNECT_ENABLED).toBe(true);
    expect(config.CLERK_PUBLISHABLE_KEY).toBe("pk_test_build_configured");
    expect(config.RELAY_URL).toBe("https://relay.example.test");
  });
});
