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
</script>

<svelte:head>
	<title>My List - Summer Movie Wager {year}</title>
</svelte:head>

<div class="mx-auto flex h-dvh min-h-[460px] max-w-6xl flex-col px-2 py-2 sm:px-4 sm:py-4">
	<header class="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
		<div>
			<h1 class="text-xl sm:text-2xl font-bold text-slate-900">
				My List for Summer {year}
			</h1>
			<p class="mt-1 text-sm text-slate-500">
				Tap to pick or drag by the dots &bull; {picks.count}/13 picked
			</p>
		</div>
		<div class="flex w-full items-center justify-between gap-2 sm:w-auto sm:gap-4">
			<label class="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
				<input
					type="checkbox"
					bind:checked={unsullied.current}
					class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
				/>
				Unsullied
			</label>
			<button
				type="button"
				onclick={handleReset}
				disabled={picks.count === 0}
				class="rounded-md border px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 {confirmingReset
					? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
					: 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}"
			>
				{confirmingReset ? 'Click again to confirm' : 'Reset list'}
			</button>
		</div>
	</header>

	<div class="grid min-h-0 flex-1 grid-cols-1 grid-rows-[2fr_3fr] gap-2 md:grid-cols-2 md:grid-rows-1 md:gap-6">
		<div class="min-h-0 min-w-0 rounded-lg bg-slate-100 p-2 lg:p-4">
			<AvailableMovies />
		</div>
		<div class="min-h-0 min-w-0 rounded-lg bg-slate-100 p-2 lg:p-4">
			<PicksList />
		</div>
	</div>
</div>
