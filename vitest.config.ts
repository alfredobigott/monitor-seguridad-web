import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Los tests usan una base SQLite en memoria: no tocan data/monitor.db.
    env: { DB_PATH: ":memory:" },
  },
});
