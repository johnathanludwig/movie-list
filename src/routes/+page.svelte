<script lang="ts">
	import { year } from '#lib/movies.js';
	import { picks } from '#lib/picks.svelte.js';
	import { unsullied } from '#lib/settings.svelte.js';
	import AvailableMovies from '#lib/components/AvailableMovies.svelte';
	import PicksList from '#lib/components/PicksList.svelte';

	// Reset requires a second click to confirm, auto-cancelling after a few seconds.
	let confirmingReset = $state(false);
	let resetTimeout: ReturnType<typeof setTimeout> | undefined;

	function handleReset() {
		if (!confirmingReset) {
			confirmingReset = true;
			resetTimeout = setTimeout(() => {
				confirmingReset = false;
			}, 3000);
			return;
		}

		clearTimeout(resetTimeout);
		confirmingReset = false;
		picks.reset();
	}

	let panel = $state('Split');
</script>

<svelte:head>
	<title>My List - Summer Movie Wager {year}</title>
</svelte:head>

<main class="mx-auto flex h-dvh min-h-[460px] max-w-6xl flex-col px-3 py-2 md:p-6">
	<header class="flex flex-wrap items-center justify-between gap-2 border-b-4 border-double pb-2 md:pb-4">
		<div>
			<p class="font-mono text-xs font-bold tracking-widest text-rust">SUMMER {year}</p>
			<h1 class="text-3xl font-bold tracking-tight md:text-5xl">Summer Movie Wager</h1>
		</div>
		<div class="flex w-full items-center justify-between gap-4 text-sm md:w-auto">
			<label class="flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={unsullied.current} class="size-4 accent-rust" />
				Blur posters
			</label>
			<button type="button" onclick={handleReset} disabled={picks.count === 0}
				class="rounded border px-2 py-1 disabled:opacity-50 {confirmingReset ? 'bg-rust text-white' : ''}">
				{confirmingReset ? 'Click again to confirm' : 'Reset list'}
			</button>
		</div>
	</header>
	<div class="switch my-1 flex md:hidden">
		{#each ['Browse', 'Split', 'My picks'] as name (name)}
			<button class="flex-1" aria-pressed={panel === name} onclick={() => panel = name}>
				{name}{name === 'My picks' ? ' (' + picks.count + ')' : ''}
			</button>
		{/each}
	</div>
	<div class="grid min-h-0 flex-1 gap-2 md:mt-4 md:grid-cols-[1.1fr_1fr] md:grid-rows-1 md:gap-8 {panel === 'Split' ? 'grid-rows-2' : 'grid-rows-1'}">
		<div class="min-h-0 min-w-0 md:block" class:hidden={panel === 'My picks'}>
			<AvailableMovies />
		</div>
		<div class="min-h-0 min-w-0 md:block" class:hidden={panel === 'Browse'}>
			<PicksList />
		</div>
	</div>
</main>
