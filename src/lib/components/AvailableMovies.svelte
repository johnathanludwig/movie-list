<script lang="ts">
	import {
		draggable,
		dropTargetForElements,
		monitorForElements,
	} from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
	import { onMount } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import type { Attachment } from 'svelte/attachments';
	import { movies, endDate } from '#lib/movies.js';
	import { gridView } from '#lib/settings.svelte.js';
	import { picks } from '#lib/picks.svelte.js';
	import DragHandle from './DragHandle.svelte';
	import MovieCard from './MovieCard.svelte';
	import { getMovieDragData, isMovieDragData } from './drag-data';

	type Props = {
		disabled?: boolean;
	};

	let { disabled = false }: Props = $props();

	// Track drag state
	type DragState = { type: 'idle' } | { type: 'dragging' };
	const dragStates = new SvelteMap<string, DragState>();
	let isDropTarget = $state(false);

	function getDragState(imdbId: string): DragState {
		return dragStates.get(imdbId) ?? { type: 'idle' };
	}

	function setDragState(imdbId: string, state: DragState) {
		dragStates.set(imdbId, state);
	}

	function clearDragState(imdbId: string) {
		dragStates.delete(imdbId);
	}

	const sortedMovies = $derived(
		[...movies].sort(
			(a, b) => new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime(),
		),
	);

	let query = $state('');
	const visibleMovies = $derived(sortedMovies.filter(movie =>
		!picks.has(movie.imdbId) && movie.name.toLowerCase().includes(query.trim().toLowerCase())
	));

	// Monitor for drops - when a pick is dropped here, remove it
	onMount(() => {
		return monitorForElements({
			canMonitor({ source }) {
				return isMovieDragData(source.data) && source.data.source === 'picks';
			},
			onDrop({ location, source }) {
				const target = location.current.dropTargets[0];
				if (!target) return;

				const sourceData = source.data;
				if (!isMovieDragData(sourceData)) return;

				// Check if dropped on this component's container
				if (target.data.type === 'available-container') {
					picks.remove(sourceData.imdbId);
				}
			},
		});
	});

	// Make available movies draggable
	function makeDraggable(imdbId: string): Attachment<HTMLElement> {
		return (element) => {
			if (disabled) return;

			const cleanup = draggable({
				element,
				getInitialData: () => getMovieDragData(imdbId, 'available'),
				onDragStart: () => setDragState(imdbId, { type: 'dragging' }),
				onDrop: () => clearDragState(imdbId),
			});

			return cleanup;
		};
	}

	// Make the container a drop target for picks being removed
	function makeDropTarget(): Attachment<HTMLElement> {
		return (element) => {
			if (disabled) return;

			const cleanup = dropTargetForElements({
				element,
				canDrop: ({ source }) => isMovieDragData(source.data) && source.data.source === 'picks',
				getData: () => ({ type: 'available-container' }),
				onDragEnter: () => {
					isDropTarget = true;
				},
				onDragLeave: () => {
					isDropTarget = false;
				},
				onDrop: () => {
					isDropTarget = false;
				},
			});

			return cleanup;
		};
	}
</script>

<div
	data-list="available"
	class="flex h-full flex-col rounded-lg transition-colors {isDropTarget
		? 'bg-red-50 ring-2 ring-red-500'
		: ''}"
	{@attach makeDropTarget()}
>
	<h2 class="section-title">
		Available Movies ({visibleMovies.length})
		{#if isDropTarget}
			<span class="text-sm font-normal text-red-600">Drop to remove from picks</span>
		{/if}
	</h2>
	<div class="flex items-center gap-2 py-2">
		<input type="search" bind:value={query} aria-label="Find a film" placeholder="Find a film…"
			class="min-w-0 flex-1 rounded border border-rule bg-white/50 px-2 py-1" />
		<div class="switch flex">
			<button aria-pressed={!gridView.current} onclick={() => gridView.current = false}>☰ List</button>
			<button aria-pressed={gridView.current} onclick={() => gridView.current = true}>▦ Grid</button>
		</div>
	</div>
	<div data-scroll class="min-h-0 flex-1 overflow-y-auto overscroll-contain" class:gallery={gridView.current}>
		{#each visibleMovies as movie (movie.imdbId)}
			{@const state = getDragState(movie.imdbId)}
			{@const isDragging = state.type === 'dragging'}
			<div
				data-movie={movie.imdbId}
				class="relative flex items-center transition-opacity {isDragging ? 'opacity-40' : ''}"
				style={disabled ? '' : 'cursor: grab;'}
				{@attach makeDraggable(movie.imdbId)}
			>
				{#if !disabled}
					<DragHandle imdbId={movie.imdbId} source="available" />
				{/if}
				<div class="min-w-0 flex-1">
					<MovieCard
						{movie}
						onclick={() => picks.add(movie.imdbId)}
						{disabled}
						showLinks
						{endDate}
					/>
				</div>
			</div>
		{:else}
			<p class="col-span-full py-6 text-center">{query ? 'No matching films' : 'All movies have been picked!'}</p>
		{/each}
	</div>
</div>
