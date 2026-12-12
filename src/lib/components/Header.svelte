<script lang="ts">
import { locale, t } from 'svelte-i18n';
import { Language } from '#lib/constants/language.ts';
import { gameStore } from '#lib/stores/gameStore.ts';
import { languageStore } from '#lib/stores/languageStore.ts';
import { ApplicationState } from '#lib/constants/applicationState.ts';
import HomeIcon from '#lib/components/icons/HomeIcon.svelte';

let dialog: HTMLDialogElement;

/**
 * Handles language selection change.
 *
 * Updates the application's language using `languageStore`
 * and refreshes the game cards via `gameStore`.
 *
 * @param event - The event triggered by selecting a new language.
 */
async function changeLanguage(event: Event) {
	const select = event.target as HTMLSelectElement;
	const newLanguage = select.value as Language;
	await languageStore.changeLanguage(newLanguage);
	gameStore.updateCards();
}

/** Asks for confirmation before resetting when there is progress to lose. */
function requestReset() {
	const { state, players } = $gameStore;
	const hasProgress =
		state === ApplicationState.PLAYING ||
		(state === ApplicationState.LOBBY && players.length > 0);

	if (hasProgress) dialog.showModal();
	else gameStore.reset();
}

function confirmReset() {
	dialog.close();
	gameStore.reset();
}

/** Closes the dialog when its backdrop is clicked. */
function clickDialog(event: MouseEvent) {
	if (event.target === dialog) dialog.close();
}
</script>

<select
	class="language"
	bind:value={$locale}
	on:change={changeLanguage}
	aria-label={$t('select-language')}
	title={$t('language-selection')}
>
	{#each Object.values(Language) as language (language)}
		<option value={language}>{language}</option>
	{/each}
</select>

<button
	class="reset"
	on:click={requestReset}
	aria-label={$t('back-to-start')}
	title={$t('back-to-start')}
>
	<HomeIcon size="1.3rem" />
</button>

<dialog
	class="confirm-reset"
	bind:this={dialog}
	on:click={clickDialog}
	aria-labelledby="confirm-reset-title"
>
	<h2 id="confirm-reset-title">{$t('leave-game.title')}</h2>
	<p>{$t('leave-game.description')}</p>
	<form method="dialog" class="confirm-reset__actions">
		<!-- svelte-ignore a11y_autofocus -->
		<button class="button" autofocus>{$t('leave-game.cancel')}</button>
		<button type="button" class="button button--chili" on:click={confirmReset}>
			{$t('leave-game.confirm')}
		</button>
	</form>
</dialog>

<style>
/* Ink discs with a foam rim, readable over both the foam and the empty glass. */
.reset,
.language {
	position: absolute;
	top: 1rem;
	z-index: 1;
	width: 2.75rem;
	height: 2.75rem;
	padding: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	text-align: center;
	border-radius: 50%;
	border: 2px solid rgba(255, 249, 238, 0.85);
	background: var(--ink);
	color: var(--foam);
	box-shadow: 0 6px 14px -6px rgba(11, 17, 48, 0.7);
	cursor: pointer;
	transition: transform 0.12s var(--ease-out);

	/* Needed for WebKit compatibility */
	appearance: none;
	-webkit-appearance: none;
	text-align-last: center;
}

.reset:focus-visible,
.language:focus-visible {
	box-shadow: 0 0 0 3px var(--beer-high);
}

.reset:active,
.language:active {
	transform: scale(0.94);
}

.reset {
	right: 1rem;
	line-height: 0;
}

.language {
	left: 1rem;
	font-weight: 700;
	font-size: 1rem;
	line-height: 1;
}

.language option {
	color: var(--ink);
	background: var(--paper);
}

.confirm-reset {
	width: min(100% - 2rem, 22rem);
	margin: auto;
	padding: 1.75rem 1.75rem 1.5rem;
	border: 0;
	border-radius: 22px;
	background: var(--paper);
	color: var(--ink);
	text-align: center;
	box-shadow:
		0 4px 0 var(--paper-edge),
		0 24px 48px -12px rgba(11, 17, 48, 0.7);
}

.confirm-reset[open] {
	animation: drop-in 0.5s cubic-bezier(0.2, 0.9, 0.25, 1.15) both;
}

.confirm-reset::backdrop {
	background: rgba(20, 28, 51, 0.75);
	-webkit-backdrop-filter: blur(3px);
	backdrop-filter: blur(3px);
}

.confirm-reset h2 {
	margin-bottom: 0.4rem;
	font-size: 1.75rem;
}

.confirm-reset p {
	margin-bottom: 1.5rem;
	color: var(--ink-soft);
}

.confirm-reset__actions {
	display: flex;
	flex-wrap: wrap;
	gap: 0.75rem;
	justify-content: center;
}

@keyframes drop-in {
	from {
		opacity: 0;
		transform: translateY(-24px) rotate(4deg) scale(0.9);
	}
}
</style>
