// Bench v2 cloud tests: only on the Firebase emulator (npm run test:bench-cloud starts it). Not part of npm test.
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['tests/proto-bench-v2/cloud/**/*.cloud.mjs'], environment: 'node', testTimeout: 20000, fileParallelism: false } });
