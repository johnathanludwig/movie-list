import type { Attachment } from 'svelte/attachments';
import { moviesByImdbId } from '#lib/movies.js';
import { picks } from '#lib/picks.svelte.js';
import type { MovieDragSource } from './drag-data';

// Handles use pointer capture so touch drags don't need a long press. The rest
// of each row keeps native scrolling, clicks and desktop drag-and-drop.
export function movieDrag(imdbId: string, source: MovieDragSource): Attachment<HTMLElement> {
	return (handle) => {
		let cancel: (() => void) | undefined;

		function start(event: PointerEvent) {
			if (!event.isPrimary || event.button !== 0 || cancel) return;
			event.preventDefault();
			const { pointerId, clientX, clientY } = event;
			handle.setPointerCapture(pointerId);
			const row = handle.closest<HTMLElement>('[data-movie]')!;
			const listeners = new AbortController();
			const { signal } = listeners;
			let preview: HTMLElement | undefined;
			let marked: HTMLElement | undefined;
			let frame = 0;
			let x = clientX;
			let y = clientY;

			function clearMark() {
				if (marked) delete marked.dataset.drop;
				marked = undefined;
			}

			function target(scroll: boolean) {
				clearMark();
				const panel = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-list]');
				if (!panel) return;
				if (panel.dataset.list === 'available') {
					if (source !== 'picks') return;
					marked = panel;
					panel.dataset.drop = 'remove';
					return () => picks.remove(imdbId);
				}

				const list = panel.querySelector<HTMLElement>('[data-scroll]')!;
				const { top, bottom, height } = list.getBoundingClientRect();
				const margin = Math.min(48, height / 4);
				if (scroll && y >= top && y <= bottom) {
					const speed = Math.max(0, y - bottom + margin) - Math.max(0, top + margin - y);
					const previous = list.scrollTop;
					list.scrollTop += speed / 4;
					if (list.scrollTop !== previous) frame = requestAnimationFrame(draw);
				}

				// Compare midpoints so gaps between cards are valid targets too.
				const rows = [...list.querySelectorAll<HTMLElement>('[data-movie]')];
				const next = rows.find((item) => {
					const rect = item.getBoundingClientRect();
					return y < rect.top + rect.height / 2;
				});
				const index = next ? rows.indexOf(next) : rows.length;
				if (next === row || rows[index - 1] === row) return;
				marked = next ?? rows.at(-1) ?? list;
				marked.dataset.drop = next ? 'before' : rows.length ? 'after' : 'empty';
				return () => {
					const ids = picks.items.map((pick) => pick.imdbId).filter((id) => id !== imdbId);
					const before = next?.dataset.movie;
					ids.splice(before ? ids.indexOf(before) : ids.length, 0, imdbId);
					picks.reorder(ids);
				};
			}

			function draw() {
				if (!preview) return;
				preview.style.left = Math.max(8, Math.min(x - 24, innerWidth - preview.offsetWidth - 8)) + 'px';
				preview.style.top = (y < 70 ? y + 24 : y - 60) + 'px';
				frame = 0;
				target(true);
			}

			function finish() {
				listeners.abort();
				cancelAnimationFrame(frame);
				clearMark();
				preview?.remove();
				row.classList.remove('opacity-40');
				if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
				cancel = undefined;
			}

			cancel = finish;
			handle.addEventListener('pointermove', (e) => {
				if (e.pointerId !== pointerId) return;
				x = e.clientX;
				y = e.clientY;
				if (preview) {
					if (!frame) frame = requestAnimationFrame(draw);
					return;
				}
				if (Math.hypot(x - clientX, y - clientY) < 5) return;
				preview = document.createElement('div');
				preview.className = 'pointer-events-none fixed z-50 max-w-[85vw] truncate rounded-lg bg-indigo-700 px-4 py-2 font-medium text-white shadow-lg';
				preview.textContent = moviesByImdbId[imdbId].name;
				document.body.append(preview);
				row.classList.add('opacity-40');
				draw();
			}, { signal });
			handle.addEventListener('pointerup', (e) => {
				if (e.pointerId !== pointerId) return;
				x = e.clientX;
				y = e.clientY;
				const drop = preview && target(false);
				finish();
				drop?.();
			}, { signal });
			handle.addEventListener('lostpointercapture', finish, { signal });
			handle.addEventListener('pointercancel', finish, { signal });
			window.addEventListener('blur', finish, { signal });
			window.addEventListener('keydown', (e) => {
				if (e.key === 'Escape') finish();
			}, { signal });
		}

		// Stop the browser interpreting a fast drag as a fling and swallowing the next tap.
		const preventGesture = (e: TouchEvent) => e.preventDefault();
		handle.addEventListener('touchstart', preventGesture, { passive: false });
		handle.addEventListener('pointerdown', start);
		return () => {
			cancel?.();
			handle.removeEventListener('pointerdown', start);
			handle.removeEventListener('touchstart', preventGesture);
		};
	};
}
