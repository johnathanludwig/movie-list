import { PersistedState } from 'runed';
import { booleanSerializer } from './storage.ts';

// Shared UI settings, persisted to localStorage. Import directly wherever needed
// instead of threading through props.

// "Unsullied" mode blurs posters to stay spoiler-free. On by default.
export const unsullied = new PersistedState<boolean>('movie-list:unsullied', true, {
	serializer: booleanSerializer(true),
});

export const gridView = new PersistedState<boolean>('movie-list:grid', false, {
	serializer: booleanSerializer(false),
});
