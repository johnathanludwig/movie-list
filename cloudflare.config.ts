import { defineConfig } from 'cf/config';

// Worker settings for @sveltejs/adapter-cloudflare. The adapter supplies the
// Worker entrypoint and the ASSETS binding itself, so neither is listed here.
export default defineConfig({
	worker: {
		name: 'movie-list',
		compatibilityDate: '2026-06-28',
		compatibilityFlags: ['nodejs_als'],
		workersDev: true,
		previewUrls: true
	}
});
