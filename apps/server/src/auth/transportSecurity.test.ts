import { describe, expect, it } from "@effect/vitest";
import * as Option from "effect/Option";
import type * as HttpServerRequest from "effect/http/HttpServerRequest";

import { classifyRequestTransport, transportAllowedByPolicy } from "./transportSecurity.ts";

const request = (remoteAddress: string, headers: Record<string, string> = {}) =>
  ({
    remoteAddress: Option.some(remoteAddress),
    headers,
  }) as Pick<HttpServerRequest.HttpServerRequest, "remoteAddress" | "headers">;

describe("classifyRequestTransport", () => {
  it("classifies loopback and SSH-forwarded traffic as loopback", () => {
    expect(classifyRequestTransport(request("127.0.0.1"))).toBe("loopback");
    expect(classifyRequestTransport(request("::1"))).toBe("loopback");
  });

  it("classifies Tailscale peers as tailscale", () => {
    expect(classifyRequestTransport(request("100.64.0.1"))).toBe("tailscale");
    expect(classifyRequestTransport(request("fd7a:115c:a1e0::1"))).toBe("tailscale");
    expect(classifyRequestTransport(request("10.0.0.5", { "x-forwarded-for": "foo.ts.net" }))).toBe(
      "lan-or-proxy",
    );
  });

  it("classifies tunnel headers as tunnel even behind loopback", () => {
    expect(classifyRequestTransport(request("127.0.0.1", { "cf-ray": "abc" }))).toBe("tunnel");
    expect(classifyRequestTransport(request("127.0.0.1", { "cf-connecting-ip": "1.2.3.4" }))).toBe(
      "tunnel",
    );
  });

  it("classifies a proxied public client as lan-or-proxy", () => {
    expect(classifyRequestTransport(request("127.0.0.1", { "x-forwarded-for": "8.8.8.8" }))).toBe(
      "lan-or-proxy",
    );
    expect(classifyRequestTransport(request("192.168.1.20"))).toBe("lan-or-proxy");
  });
});

describe("transportAllowedByPolicy", () => {
  it("allows everything under any", () => {
    for (const kind of ["loopback", "tailscale", "tunnel", "lan-or-proxy"] as const) {
      expect(transportAllowedByPolicy(kind, "any")).toBe(true);
    }
  });

  it("allows only loopback and tailscale under private-e2ee-only", () => {
    expect(transportAllowedByPolicy("loopback", "private-e2ee-only")).toBe(true);
    expect(transportAllowedByPolicy("tailscale", "private-e2ee-only")).toBe(true);
    expect(transportAllowedByPolicy("tunnel", "private-e2ee-only")).toBe(false);
    expect(transportAllowedByPolicy("lan-or-proxy", "private-e2ee-only")).toBe(false);
  });
});
