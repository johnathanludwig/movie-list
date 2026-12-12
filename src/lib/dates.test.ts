import { afterEach, describe, expect, it } from 'vitest';
import { countWeekends, formatReleaseDate } from './dates.ts';

// Node re-reads process.env.TZ on assignment, so each case can pin a timezone.
// The west-of-UTC zones are the ones that broke before: a bare 'YYYY-MM-DD'
// parses as UTC midnight and rendered as the previous day there.
const TIMEZONES = ['UTC', 'America/Los_Angeles', 'America/New_York', 'Pacific/Honolulu', 'Asia/Tokyo'];
const originalTz = process.env.TZ;

afterEach(() => {
	if (originalTz === undefined) delete process.env.TZ;
	else process.env.TZ = originalTz;
});

describe.each(TIMEZONES)('in %s', (tz) => {
	it('formats the release date without shifting the calendar day', () => {
		process.env.TZ = tz;
		expect(formatReleaseDate('2026-06-19')).toBe('Jun 19');
		expect(formatReleaseDate('2026-05-01')).toBe('May 1');
		expect(formatReleaseDate('2026-09-04')).toBe('Sep 4');
	});

	it('counts weekends by their Saturday, inclusive of both ends', () => {
		process.env.TZ = tz;
		// Fri Jun 19 -> Mon Sep 7: Saturdays Jun 20, 27; Jul 4-25 (4); Aug 1-29 (5); Sep 5.
		expect(countWeekends('2026-06-19', '2026-09-07')).toBe(12);
		// Fri Sep 4 -> Mon Sep 7: only Sat Sep 5.
		expect(countWeekends('2026-09-04', '2026-09-07')).toBe(1);
		// A Saturday release counts its own weekend; a Saturday end date counts too.
		expect(countWeekends('2026-07-04', '2026-07-04')).toBe(1);
		expect(countWeekends('2026-07-03', '2026-07-11')).toBe(2);
		// No Saturday in range, or an inverted range.
		expect(countWeekends('2026-07-05', '2026-07-10')).toBe(0);
		expect(countWeekends('2026-09-08', '2026-09-07')).toBe(0);
	});

	it('is unaffected by the US DST change inside the range', () => {
		process.env.TZ = tz;
		// DST ends Sun Nov 1 2026 in US zones; Saturdays Oct 24, 31, Nov 7.
		expect(countWeekends('2026-10-23', '2026-11-08')).toBe(3);
	});
});
