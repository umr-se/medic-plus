import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { NextConfig } from "next";

function loadRootEnv(): Record<string, string> {
  const candidates = [resolve(process.cwd(), "..", ".env"), resolve(process.cwd(), ".env")];

  for (const candidate of candidates) {
    try {
      const contents = readFileSync(candidate, "utf8");
      const entries: [string, string][] = [];

      for (const rawLine of contents.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;

        const separator = line.indexOf("=");
        if (separator < 1) continue;

        const key = line.slice(0, separator).trim();
        let value = line.slice(separator + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        entries.push([key, value]);
      }

      return Object.fromEntries(entries);
    } catch {
      continue;
    }
  }

  return {};
}

const rootEnv = loadRootEnv();

const nextConfig: NextConfig = {
  output: "standalone",
  env: {
    NEXT_PUBLIC_API_URL:
      rootEnv.NEXT_PUBLIC_API_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:8000/api",
    NEXT_PUBLIC_BACKEND_URL:
      rootEnv.NEXT_PUBLIC_BACKEND_URL ??
      process.env.NEXT_PUBLIC_BACKEND_URL ??
      "http://localhost:8000",
  },
};

export default nextConfig;
