import { describe, expect, it } from 'vitest';
import { endDate, movies, moviesByImdbId, startDate, year } from './movies.ts';

// Validates the hand-maintained catalog so a typo in movies.ts fails the build
// instead of silently breaking a card, a link, or the weekend count.

function isRealDate(dateStr: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
	const d = new Date(`${dateStr}T00:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === dateStr;
}

function duplicates<T>(values: T[]): T[] {
	return values.filter((v, i) => values.indexOf(v) !== i);
}

describe('movie catalog', () => {
	it('is non-empty', () => {
		expect(movies.length).toBeGreaterThan(0);
	});

	it('has unique names, IMDb IDs, TMDB IDs, and Box Office Mojo IDs', () => {
		expect(duplicates(movies.map((m) => m.name))).toEqual([]);
		expect(duplicates(movies.map((m) => m.imdbId))).toEqual([]);
		expect(duplicates(movies.map((m) => m.tmdbId))).toEqual([]);
		expect(duplicates(movies.flatMap((m) => (m.bomId ? [m.bomId] : [])))).toEqual([]);
	});

	it.each(movies.map((m) => [m.name, m] as const))('%s has well-formed fields', (_, movie) => {
		expect(movie.name.trim()).toBe(movie.name);
		expect(movie.name).not.toBe('');
		expect(movie.imdbId).toMatch(/^tt\d{7,}$/);
		expect(Number.isInteger(movie.tmdbId) && movie.tmdbId > 0).toBe(true);
		if (movie.bomId !== undefined) expect(movie.bomId).toMatch(/^rl\d+$/);
		if (movie.posterPath !== undefined) expect(movie.posterPath).toMatch(/^\/\w+\.jpg$/);

		expect(isRealDate(movie.releaseDate), movie.releaseDate).toBe(true);
		expect(movie.releaseDate.startsWith(`${year}-`)).toBe(true);
		expect(movie.releaseDate >= startDate).toBe(true);
		expect(movie.releaseDate <= endDate).toBe(true);
	});

	it('has a valid release window in the wager year', () => {
		expect(isRealDate(startDate)).toBe(true);
		expect(startDate.startsWith(`${year}-`)).toBe(true);
		expect(startDate <= endDate).toBe(true);
		expect(isRealDate(endDate)).toBe(true);
		expect(endDate.startsWith(`${year}-`)).toBe(true);
	});

	it('indexes every movie by IMDb ID', () => {
		expect(Object.keys(moviesByImdbId)).toHaveLength(movies.length);
		for (const movie of movies) expect(moviesByImdbId[movie.imdbId]).toBe(movie);
	});
});
