import { describe, expect, it } from 'vitest';
import { booleanSerializer, pickIdsSerializer } from './storage.ts';

describe('pickIdsSerializer', () => {
	const { serialize, deserialize } = pickIdsSerializer(new Set(['tt1', 'tt2', 'tt3']));

	it('round-trips a valid ranked list', () => {
		expect(deserialize(serialize(['tt3', 'tt1']))).toEqual(['tt3', 'tt1']);
		expect(deserialize('[]')).toEqual([]);
	});

	it('drops unknown IDs, non-strings, and duplicates while keeping rank order', () => {
		expect(deserialize(JSON.stringify(['tt2', 'tt999', 7, null, 'tt1', 'tt2']))).toEqual([
			'tt2',
			'tt1',
		]);
	});

	it.each(['{not json', '', '{}', '"tt1"', 'null', '42'])('falls back to [] for %j', (raw) => {
		expect(deserialize(raw)).toEqual([]);
	});
});

describe('booleanSerializer', () => {
	const { serialize, deserialize } = booleanSerializer(true);

	it('round-trips booleans', () => {
		expect(deserialize(serialize(false))).toBe(false);
		expect(deserialize(serialize(true))).toBe(true);
	});

	it.each(['{not json', '', '"false"', '0', 'null'])('falls back to the default for %j', (raw) => {
		expect(deserialize(raw)).toBe(true);
	});
});
