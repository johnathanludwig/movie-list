// Defensive (de)serializers for state persisted in localStorage. Stored values
// can be corrupt, hand-edited, or written by an older catalog, and runed's
// PersistedState yields `undefined` when parsing fails, so every reader here
// falls back to a safe value instead of crashing the page.

type Serializer<T> = {
	serialize: (value: T) => string;
	deserialize: (raw: string) => T;
};

function tryParse(raw: string): unknown {
	try {
		return JSON.parse(raw);
	} catch {
		return undefined;
	}
}

/**
 * Picked IMDb IDs, in rank order. Drops anything that isn't a known movie ID
 * (e.g. a movie removed from the catalog) and any duplicates.
 */
export function pickIdsSerializer(knownIds: ReadonlySet<string>): Serializer<string[]> {
	return {
		serialize: JSON.stringify,
		deserialize(raw) {
			const value = tryParse(raw);
			if (!Array.isArray(value)) return [];
			const ids = value.filter((id): id is string => typeof id === 'string' && knownIds.has(id));
			return [...new Set(ids)];
		},
	};
}

/** A boolean flag, falling back to `fallback` for anything that isn't a boolean. */
export function booleanSerializer(fallback: boolean): Serializer<boolean> {
	return {
		serialize: JSON.stringify,
		deserialize(raw) {
			const value = tryParse(raw);
			return typeof value === 'boolean' ? value : fallback;
		},
	};
}
