<script lang="ts">
	import type { Movie } from '#lib/movies.js';
	import { unsullied } from '#lib/settings.svelte.js';
	import { countWeekends, formatReleaseDate } from '#lib/dates.js';
	import MovieLinks from './MovieLinks.svelte';

	type Props = {
		movie: Movie;
		onclick?: () => void;
		disabled?: boolean;
		showRemove?: boolean;
		onremove?: () => void;
		showLinks?: boolean;
		endDate?: string;
	};

	let {
		movie,
		onclick,
		disabled = false,
		showRemove = false,
		onremove,
		showLinks = false,
		endDate,
	}: Props = $props();

	const weekendsInSeason = $derived(
		endDate ? countWeekends(movie.releaseDate, endDate) : null,
	);

	let failedPoster = $state<string>();
	const posterUrl = $derived(
		movie.posterPath ? `https://image.tmdb.org/t/p/w185${movie.posterPath}` : null,
	);
</script>

<div class="film relative flex min-w-0 items-center gap-2 py-2">
	<div class="cover relative grid w-10 shrink-0 place-items-center overflow-hidden rounded-sm"
		style:background={['#823f32', '#31675d', '#574563', '#87502c', '#41536b'][movie.tmdbId % 5]}>
		{#if posterUrl}
			<img onerror={(event) => failedPoster = event.currentTarget.getAttribute('src') ?? undefined}
				class:hidden={failedPoster === posterUrl} draggable="false" src={posterUrl} alt={movie.name}
				class="absolute inset-0 size-full object-cover {unsullied.current ? 'blur-md opacity-40' : ''}" />
		{/if}
		{#if unsullied.current || !posterUrl || failedPoster === posterUrl}
			<span aria-hidden="true" class="relative font-serif text-xl font-bold italic text-white">{movie.name[0]}</span>
		{/if}
	</div>
	<div class="min-w-0 flex-1">
		{#snippet details()}
			<span class="film-title block text-base leading-tight font-bold wrap-anywhere">{movie.name}</span>
			<span class="block text-xs leading-5 text-stone-600">
				{formatReleaseDate(movie.releaseDate)}
				{#if weekendsInSeason !== null}
					· <span class:text-rust={weekendsInSeason <= 2}>{weekendsInSeason} {weekendsInSeason === 1 ? 'weekend' : 'weekends'}</span>
				{/if}
			</span>
		{/snippet}
		{#if onclick}
			<button type="button" {onclick} {disabled} class="pick block w-full text-left">
				{@render details()}
				<span class="add" aria-hidden="true">+</span>
			</button>
		{:else}
			{@render details()}
		{/if}
		{#if showLinks}
			<MovieLinks imdbId={movie.imdbId} tmdbId={movie.tmdbId} bomId={movie.bomId} />
		{/if}
	</div>
	{#if showRemove && onremove}
		<button type="button" class="h-11 w-9 shrink-0 text-xl hover:text-rust"
			onclick={onremove} aria-label="Remove {movie.name}">×</button>
	{/if}
</div>
