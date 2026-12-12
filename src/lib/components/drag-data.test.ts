import { describe, expect, it } from 'vitest';
import { getMovieDragData, isMovieDragData } from './drag-data.ts';

describe('movie drag data', () => {
	it('round-trips through the type guard', () => {
		const data = getMovieDragData('tt29355505', 'picks');
		expect(isMovieDragData(data)).toBe(true);
		expect(data).toMatchObject({ imdbId: 'tt29355505', source: 'picks' });
	});

	it('rejects data from other drag sources', () => {
		expect(isMovieDragData({})).toBe(false);
		expect(isMovieDragData({ type: 'picks-container' })).toBe(false);
		// A look-alike without the private symbol key is not ours.
		expect(isMovieDragData({ imdbId: 'tt29355505', source: 'available' })).toBe(false);
	});
});
