import { test, expect, type Page } from '@playwright/test';

// End-to-end coverage for the Summer Movie Wager list builder. Each test starts
// from a fresh browser context, so localStorage is empty unless we set it.

const PICKS_KEY = 'movie-list:picks';
const UNSULLIED_KEY = 'movie-list:unsullied';

// Any available movie card's accessible name contains a "N weekend(s)" badge,
// which the Reset / Unsullied / Remove buttons never do — handy for grabbing
// real movie cards without depending on a specific title.
const availableCards = (page: Page) => page.getByRole('button', { name: /weekend/i });

// Picked rows expose a "Remove <title>" button; their DOM order is the rank order.
const removeButtons = (page: Page) => page.getByRole('button', { name: /^Remove / });

/** Title of each pick in current rank order. */
async function picksOrder(page: Page): Promise<string[]> {
	return page.evaluate(() =>
		[...document.querySelectorAll('[aria-label^="Remove "]')].map((b) =>
			b.getAttribute('aria-label')!.replace(/^Remove /, '')
		)
	);
}

/**
 * Drive a drag-and-drop the way @atlaskit/pragmatic-drag-and-drop expects it.
 *
 * The library is built on the native HTML5 Drag-and-Drop API, which Playwright's
 * mouse / dragTo helpers do NOT trigger (verified: a synthetic mouse drag leaves
 * the list untouched). So we dispatch real DragEvents carrying a single shared
 * DataTransfer, which is the exact sequence the library's adapters listen for.
 */
async function dragMovie(
	page: Page,
	sourceTitle: string,
	target: { onMovie: string; edge: 'top' | 'bottom' } | { onColumn: 'Available Movies' | 'Your Picks' }
): Promise<void> {
	await page.getByText(sourceTitle, { exact: true }).first().waitFor();
	await page.evaluate(
		async ({ sourceTitle, target }) => {
			const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

			const draggableRow = (title: string) => {
				const el = [...document.querySelectorAll<HTMLElement>('[draggable="true"]')].find((e) =>
					e.textContent?.includes(title)
				);
				if (!el) throw new Error(`No draggable row containing "${title}"`);
				return el;
			};

			const column = (heading: string) => {
				const h2 = [...document.querySelectorAll('h2')].find((h) =>
					h.textContent?.includes(heading)
				);
				const col = h2?.closest('div');
				if (!col) throw new Error(`No column for heading "${heading}"`);
				return col;
			};

			const source = draggableRow(sourceTitle);
			let dropTarget: Element;
			let yFrac: number;
			if ('onMovie' in target) {
				dropTarget = draggableRow(target.onMovie);
				yFrac = target.edge === 'top' ? 0.1 : 0.9; // which edge to insert against
			} else {
				dropTarget = column(target.onColumn);
				yFrac = 0.9; // empty space below the items
			}

			const dataTransfer = new DataTransfer();
			const fire = (el: Element, type: string, frac: number) => {
				const r = el.getBoundingClientRect();
				el.dispatchEvent(
					new DragEvent(type, {
						bubbles: true,
						cancelable: true,
						dataTransfer,
						clientX: r.x + r.width / 2,
						clientY: r.y + r.height * frac
					})
				);
			};

			fire(source, 'dragstart', 0.5);
			await wait(50);
			fire(dropTarget, 'dragenter', yFrac);
			fire(dropTarget, 'dragover', yFrac);
			await wait(50);
			fire(dropTarget, 'dragover', yFrac);
			await wait(50);
			fire(dropTarget, 'drop', yFrac);
			fire(source, 'dragend', 0.5);
			await wait(50);
		},
		{ sourceTitle, target }
	);
}

test.beforeEach(async ({ page }) => {
	await page.goto('/');
});

test.describe('initial state', () => {
	test('renders the header, both columns, and a clean slate', async ({ page }) => {
		await expect(page).toHaveTitle('My List - Summer Movie Wager 2027');
		await expect(page.getByRole('heading', { level: 1, name: 'Summer Movie Wager' })).toBeVisible();
		await expect(page.getByText('0/13 picked')).toBeVisible();

		// All 34 movies start available, none picked.
		await expect(page.getByRole('heading', { name: 'Available Movies (34)' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Your Picks' })).toBeVisible();
		await expect(page.getByText('Need 13 more')).toBeVisible();
		await expect(availableCards(page)).toHaveCount(34);

		// Reset is a no-op with nothing picked.
		await expect(page.getByRole('button', { name: 'Reset list' })).toBeDisabled();

		// Spoiler-free mode is on by default.
		await expect(page.getByRole('checkbox', { name: 'Unsullied' })).toBeChecked();
	});
});

test.describe('picking and removing', () => {
	test('clicking an available movie adds it to picks', async ({ page }) => {
		await page.getByRole('button', { name: 'Spider-Man: Beyond the Spider-Verse' }).click();

		await expect(page.getByText('1/13 picked')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Available Movies (33)' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Your Picks' })).toBeVisible();
		await expect(page.getByText('Need 12 more')).toBeVisible();

		// It moved out of the available column and now has a remove control.
		await expect(page.getByRole('button', { name: 'Remove Spider-Man: Beyond the Spider-Verse' })).toBeVisible();
		await expect(availableCards(page)).toHaveCount(33);
	});

	test('the remove button puts a movie back in the available list', async ({ page }) => {
		await page.getByRole('button', { name: 'Shrek 5' }).click();
		await expect(page.getByRole('button', { name: 'Remove Shrek 5' })).toBeVisible();

		await page.getByRole('button', { name: 'Remove Shrek 5' }).click();

		await expect(page.getByText('0/13 picked')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Available Movies (34)' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Remove Shrek 5' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Shrek 5' })).toBeVisible();
	});
});

test.describe('reset', () => {
	test('requires a second click to confirm before clearing', async ({ page }) => {
		await page.getByRole('button', { name: 'Man of Tomorrow' }).click();
		await page.getByRole('button', { name: 'Bad Fairies' }).click();
		await expect(removeButtons(page)).toHaveCount(2);

		// First click only arms the confirmation.
		await page.getByRole('button', { name: 'Reset list' }).click();
		await expect(page.getByRole('button', { name: 'Click again to confirm' })).toBeVisible();
		await expect(removeButtons(page)).toHaveCount(2);

		// Second click actually clears the list.
		await page.getByRole('button', { name: 'Click again to confirm' }).click();
		await expect(page.getByText('0/13 picked')).toBeVisible();
		await expect(removeButtons(page)).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Reset list' })).toBeDisabled();
	});

	test('auto-cancels the confirmation after a few seconds', async ({ page }) => {
		await page.getByRole('button', { name: 'Man of Tomorrow' }).click();
		await page.getByRole('button', { name: 'Reset list' }).click();
		await expect(page.getByRole('button', { name: 'Click again to confirm' })).toBeVisible();

		// The confirm window is 3s; after it lapses the button reverts and the pick survives.
		await expect(page.getByRole('button', { name: 'Reset list' })).toBeVisible({ timeout: 5000 });
		await expect(removeButtons(page)).toHaveCount(1);
	});
});

test.describe('unsullied (spoiler-free) mode', () => {
	test('blurs posters when on and reveals them when off', async ({ page }) => {
		await page.getByRole('button', { name: 'Spider-Man: Beyond the Spider-Verse' }).click();
		const poster = page.locator('img[alt="Spider-Man: Beyond the Spider-Verse"]').first();

		// On by default -> blurred.
		await expect(poster).toHaveClass(/blur-md/);

		await page.getByRole('checkbox', { name: 'Unsullied' }).uncheck();
		await expect(poster).not.toHaveClass(/blur-md/);

		await page.getByRole('checkbox', { name: 'Unsullied' }).check();
		await expect(poster).toHaveClass(/blur-md/);
	});
});

test.describe('ranking and dark horses', () => {
	test('numbers the top 10 and marks slots 11-13 as dark horses', async ({ page }) => {
		// Add 13 movies by repeatedly taking the top available card.
		for (let i = 0; i < 13; i++) {
			await availableCards(page).first().click();
			await expect(removeButtons(page)).toHaveCount(i + 1);
		}

		await expect(page.getByText('13/13 picked')).toBeVisible();
		// Quota met: the "Need N more" nudge is gone.
		await expect(page.getByText(/Need \d+ more/)).toHaveCount(0);

		// Ranks 1-10 are numbered; the last three are dark-horse picks.
		await expect(page.getByText('1.', { exact: true })).toBeVisible();
		await expect(page.getByText('10.', { exact: true })).toBeVisible();
		await expect(page.getByText('11.', { exact: true })).toHaveCount(0);
		await expect(page.getByText('🐴')).toHaveCount(3);
	});
});

test.describe('drag and drop', () => {
	test('reordering within picks via native drag updates the rank order', async ({ page }) => {
		await page.getByRole('button', { name: 'Man of Tomorrow' }).click();
		await page.getByRole('button', { name: 'Shrek 5' }).click();
		await page.getByRole('button', { name: 'Bad Fairies' }).click();
		expect(await picksOrder(page)).toEqual(['Man of Tomorrow', 'Shrek 5', 'Bad Fairies']);

		// Drag the last pick above the first.
		await dragMovie(page, 'Bad Fairies', { onMovie: 'Man of Tomorrow', edge: 'top' });

		await expect.poll(() => picksOrder(page)).toEqual(['Bad Fairies', 'Man of Tomorrow', 'Shrek 5']);
	});

	test('dragging an available movie onto the picks column adds it', async ({ page }) => {
		await dragMovie(page, 'Spider-Man: Beyond the Spider-Verse', { onColumn: 'Your Picks' });

		await expect(page.getByRole('button', { name: 'Remove Spider-Man: Beyond the Spider-Verse' })).toBeVisible();
		await expect(page.getByText('1/13 picked')).toBeVisible();
	});

	test('dragging a pick onto the available column removes it', async ({ page }) => {
		await page.getByRole('button', { name: 'Shrek 5' }).click();
		await expect(page.getByRole('button', { name: 'Remove Shrek 5' })).toBeVisible();

		await dragMovie(page, 'Shrek 5', { onColumn: 'Available Movies' });

		await expect(page.getByRole('button', { name: 'Remove Shrek 5' })).toHaveCount(0);
		await expect(page.getByText('0/13 picked')).toBeVisible();
	});
});

test.describe('persistence', () => {
	test('picks and the unsullied setting survive a reload', async ({ page }) => {
		await page.getByRole('button', { name: 'Man of Tomorrow' }).click();
		await page.getByRole('button', { name: 'Bad Fairies' }).click();
		await page.getByRole('checkbox', { name: 'Unsullied' }).uncheck();

		// Sanity-check what got written to localStorage.
		await expect
			.poll(() => page.evaluate((k) => localStorage.getItem(k), UNSULLIED_KEY))
			.toBe('false');
		await expect
			.poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '[]').length, PICKS_KEY))
			.toBe(2);

		await page.reload();

		await expect(page.getByText('2/13 picked')).toBeVisible();
		await expect(removeButtons(page)).toHaveCount(2);
		await expect(page.getByRole('checkbox', { name: 'Unsullied' })).not.toBeChecked();
	});
});

test.describe('external links', () => {
	test('each card links out to IMDb, TMDB, and Box Office Mojo', async ({ page }) => {
		// Spider-Man: Beyond the Spider-Verse has all three IDs in the catalog.
		const imdb = page.locator('a[href="https://www.imdb.com/title/tt16360004/"]');
		await expect(imdb.first()).toBeVisible();
		await expect(imdb.first()).toHaveAttribute('target', '_blank');
		await expect(page.locator('a[href="https://www.themoviedb.org/movie/911916"]').first()).toBeVisible();
		await expect(
			page.locator('a[href="https://www.boxofficemojo.com/release/rl1597801217/"]').first()
		).toBeVisible();
	});
});

test.describe('release dates and weekends', () => {
	// West of UTC is where a bare 'YYYY-MM-DD' used to render as the previous day.
	test.use({ timezoneId: 'America/Los_Angeles' });

	test('shows the catalog release day and weekend count without timezone drift', async ({
		page
	}) => {
		const spiderMan = page.getByRole('button', { name: /Spider-Man: Beyond the Spider-Verse/ });
		await expect(spiderMan).toContainText('Jun 18');
		await expect(spiderMan).toContainText(/12\s+weekends/);

		// Last release of the season: a single, flagged weekend.
		const simpsons = page.getByRole('button', { name: /The Simpsons vs/ });
		await expect(simpsons).toContainText('Sep 3');
		await expect(simpsons).toContainText(/\b1\s+weekend\b/);
	});
});

test.describe('keyboard', () => {
	test('Enter on a focused available movie picks it', async ({ page }) => {
		await page.getByRole('button', { name: /^Man of Tomorrow/ }).focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('button', { name: 'Remove Man of Tomorrow' })).toBeVisible();
	});
});

test.describe('stored state resilience', () => {
	test('ignores picks for movies no longer in the catalog', async ({ page }) => {
		await page.evaluate(
			(k) => localStorage.setItem(k, JSON.stringify(['tt0000001', 'tt16360004'])),
			PICKS_KEY
		);
		await page.reload();

		await expect(page.getByRole('button', { name: 'Remove Spider-Man: Beyond the Spider-Verse' })).toBeVisible();
		await expect(removeButtons(page)).toHaveCount(1);
		// The stale ID doesn't count toward the quota either.
		await expect(page.getByText('1/13 picked')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Available Movies (33)' })).toBeVisible();
	});

	test('still loads when stored picks are corrupt', async ({ page }) => {
		await page.evaluate(
			([picksKey, unsulliedKey]) => {
				localStorage.setItem(picksKey, '{not json');
				localStorage.setItem(unsulliedKey, '"maybe"');
			},
			[PICKS_KEY, UNSULLIED_KEY]
		);
		await page.reload();

		await expect(page.getByRole('heading', { name: 'Available Movies (34)' })).toBeVisible();
		await expect(page.getByText('0/13 picked')).toBeVisible();
		await expect(page.getByRole('checkbox', { name: 'Unsullied' })).toBeChecked();
		await page.getByRole('button', { name: 'Shrek 5' }).click();
		await expect(page.getByRole('button', { name: 'Remove Shrek 5' })).toBeVisible();
	});
});

test.describe('mobile drag handles', () => {
	test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

	async function touchInput(page: Page) {
		const session = await page.context().newCDPSession(page);
		return async (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', y?: number, x = 36) => {
			await session.send('Input.dispatchTouchEvent', {
				type,
				touchPoints: y === undefined ? [] : [{ x, y }]
			});
		};
	}

	test('Browse and My picks switch panels and preserve the selection', async ({ page }) => {
		const browse = page.getByRole('button', { name: 'Browse' });
		const myPicks = page.getByRole('button', { name: /My picks/ });
		const available = page.locator('[data-list="available"]');
		const picks = page.locator('[data-list="picks"]');
		await expect(page.getByRole('button', { name: 'Split' })).toHaveCount(0);
		await expect(browse).toHaveAttribute('aria-pressed', 'true');
		await expect(picks).toBeHidden();
		await expect(available.locator('.handle').first()).toBeHidden();
		await page.getByRole('searchbox').fill('Shrek');
		await availableCards(page).first().tap();
		await expect(myPicks).toHaveText('My picks (1)');
		await myPicks.tap();
		await expect(available).toBeHidden();
		await expect(picks.locator('.handle')).toBeVisible();
		await removeButtons(page).first().tap();
		await expect(picks.getByText(/Choose 10 films/)).toBeVisible();
		await browse.tap();
		await expect(page.getByRole('searchbox')).toHaveValue('Shrek');
		await expect(availableCards(page)).toHaveCount(1);
	});

	test('tablet touch can drag between columns and cancel removal', async ({ page }) => {
		await page.setViewportSize({ width: 1024, height: 844 });
		const touch = await touchInput(page);
		const available = page.locator('[data-list="available"] .handle').first();
		const picks = page.locator('[data-list="picks"]');
		const first = (await available.boundingBox())!;
		const list = (await picks.locator('[data-scroll]').boundingBox())!;
		await touch('touchStart', first.y + 32, first.x + 20);
		await touch('touchMove', list.y + 60, list.x + 20);
		await expect(page.locator('[data-drop="empty"]')).toBeVisible();
		await touch('touchEnd');
		await expect(removeButtons(page)).toHaveCount(1);
		for (const end of ['touchCancel', 'touchEnd'] as const) {
			await touch('touchStart', list.y + 40, list.x + 20);
			await touch('touchMove', first.y + 32, first.x + 20);
			await expect(page.locator('[data-drop="remove"]')).toBeVisible();
			await touch(end);
			await expect(removeButtons(page)).toHaveCount(end === 'touchCancel' ? 1 : 0);
		}
		expect(await page.evaluate(() => window.scrollY)).toBe(0);
	});

	test('holding a handle at the lower edge scrolls to the last rank', async ({ page }) => {
		for (let i = 0; i < 12; i++) await availableCards(page).first().tap();
		await page.getByRole('button', { name: /My picks/ }).tap();
		await expect(removeButtons(page)).toHaveCount(12);
		const order = await picksOrder(page);
		const list = page.locator('[data-list="picks"] [data-scroll]');
		const box = (await list.boundingBox())!;
		const touch = await touchInput(page);
		await touch('touchStart', box.y + 36);
		await touch('touchMove', box.y + box.height - 4);
		await expect(list.locator('[data-drop="after"]')).toBeInViewport();
		await touch('touchEnd');
		await expect.poll(() => picksOrder(page)).toEqual([...order.slice(1), order[0]]);
	});
});

test('grid search and external badges keep the ranking and poster preference intact', async ({ page }) => {
	await page.getByRole('button', { name: 'Shrek 5' }).click();
	await page.getByRole('button', { name: /Grid/ }).click();
	await page.getByRole('searchbox').fill('viqueens');
	await expect(availableCards(page)).toHaveCount(1);
	const mojo = page.locator('[data-list="available"]').getByRole('link', { name: 'Mojo' });
	await expect(mojo).toHaveAttribute('href', 'https://www.boxofficemojo.com/title/tt38886307/');
	await page.context().route('https://www.boxofficemojo.com/**', route => route.fulfill({ body: 'Mojo' }));
	const popup = page.waitForEvent('popup');
	await mojo.click();
	await (await popup).close();
	expect(await picksOrder(page)).toEqual(['Shrek 5']);
	await availableCards(page).first().click();
	await page.reload();
	await expect(page.getByRole('button', { name: /Grid/ })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('checkbox', { name: 'Unsullied' })).toBeChecked();
	await page.getByRole('button', { name: /List/ }).click();
	expect(await picksOrder(page)).toEqual(['Shrek 5', 'ViQueens']);
});
