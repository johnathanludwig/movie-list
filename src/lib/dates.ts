// Date helpers for catalog release dates, which are bare 'YYYY-MM-DD' strings.
//
// A bare 'YYYY-MM-DD' string passed to `new Date()` parses as UTC midnight, which
// renders as the previous day in timezones west of UTC. Everything here parses
// as *local* time instead so the calendar day never shifts.

function parseLocalDate(dateStr: string, time = '00:00:00'): Date {
	return new Date(`${dateStr}T${time}`);
}

/** Format a release date like "Jun 19", in the viewer's local calendar. */
export function formatReleaseDate(dateStr: string): string {
	return parseLocalDate(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Number of box-office weekends (counted by their Saturday) from `startDateStr`
 * through `endDateStr`, both inclusive.
 */
export function countWeekends(startDateStr: string, endDateStr: string): number {
	const current = parseLocalDate(startDateStr);
	const end = parseLocalDate(endDateStr, '23:59:59');

	let count = 0;
	while (current <= end) {
		if (current.getDay() === 6) count++; // Saturday = start of a box office weekend
		current.setDate(current.getDate() + 1);
	}
	return count;
}
