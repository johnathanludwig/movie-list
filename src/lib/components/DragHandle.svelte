<script lang="ts">
	import { movieDrag } from './movie-drag';
	import type { MovieDragSource } from './drag-data';

	let { imdbId, source, rank }: {
		imdbId: string;
		source: MovieDragSource;
		rank?: number;
	} = $props();
</script>

<div
	class="handle flex w-11 shrink-0 cursor-grab touch-none flex-col items-center justify-center self-stretch rounded-lg text-stone-600 select-none hover:bg-orange-100 hover:text-rust active:cursor-grabbing"
	{@attach movieDrag(imdbId, source)}
>
	{#if rank && rank <= 10}
		<span class="font-serif text-xl font-bold italic text-rust">{rank}.</span>
	{:else if rank && rank <= 13}
		<span>🐴</span>
	{/if}
	<svg aria-hidden="true" width="16" height="19" viewBox="0 0 22 26" fill="currentColor">
		{#each [5, 13, 21] as y (y)}
			<circle cx="7" cy={y} r="2" />
			<circle cx="15" cy={y} r="2" />
		{/each}
	</svg>
</div>
