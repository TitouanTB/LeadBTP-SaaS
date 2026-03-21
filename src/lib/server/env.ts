const requiredRuntimeEnv = ["DATABASE_URL"] as const;

for (const key of requiredRuntimeEnv) {
  if (!process.env[key]?.trim()) {
    throw new Error(`Missing required env: ${key}`);
  }
}

export const env = {
  DATABASE_URL: process.env.DATABASE_URL!,
} as const;
