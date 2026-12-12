import { defineConfig } from 'vitest/config';

// Unit tests cover plain TypeScript modules, so they skip the SvelteKit /
// Cloudflare Vite plugins (which keep dev servers alive and hang vitest's exit).
export default defineConfig({
	test: {
		include: ['src/**/*.test.ts']
	}
});
