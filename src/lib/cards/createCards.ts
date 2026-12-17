import { asset } from '$app/paths';
import { Language } from '#lib/constants/language.ts';
import { Tag } from '#lib/constants/tag.ts';
import { type LanguageData } from '#lib/interfaces/languageData.ts';
import { type Card, type LanguageSpecificCard } from '#lib/interfaces/card.ts';
import { createSeed, seededShuffle } from '#lib/utils/seed.ts';

/**
 * Converts a non-localized card into a language specific card.
 * @param card The card to convert.
 * @param lang The language to localize the card into.
 * @returns The language specific card.
 */
function toLanguageCard(card: Card, lang: Language): LanguageSpecificCard {
	const languageCard: LanguageSpecificCard = {
		id: card.id,
		title: card.title[lang],
		description: card.description[lang],
		timedEvent: card.tags.includes(Tag.EVENT),
		targetPlayer: card.tags.includes(Tag.RANDOM_TARGET),
		tags: card.tags,
	};

	if (card.negationId !== undefined) {
		languageCard.negationId = card.negationId;
	}

	if (card.negation) {
		languageCard.negation = {
			id: card.negation.id,
			title: card.negation.title[lang],
			description: card.negation.description[lang],
			timedEvent: card.negation.timedEvent,
			targetPlayer: card.negation.targetPlayer,
			tags: card.negation.tags,
			negationId: card.negation.negationId,
		};
	}

	return languageCard;
}

/**
 * Attaches negation data to cards before tag filtering is applied, so the
 * opposite card is available even when it would not pass the selected tags.
 * Excluded tags are still respected so a negation cannot surface a card the
 * player explicitly filtered out.
 * @param cards The full list of cards.
 * @param excludedTags Tags that must not appear on a negation.
 * @returns Cards with their negation data attached where applicable.
 */
function attachNegations(cards: Card[], excludedTags: Tag[]): Card[] {
	return cards.map((card) => {
		const negatedCard =
			card.negationId === undefined
				? undefined
				: cards.find((candidate) => candidate.id === card.negationId);
		if (!negatedCard) {
			return card;
		}

		// Event cards must not have negations: negation is a display/selection
		// variant and must not change timed-event or target semantics mid-game.
		const isEventCard =
			card.tags.includes(Tag.EVENT) || negatedCard.tags.includes(Tag.EVENT);
		if (isEventCard) {
			return card;
		}

		const isExcluded =
			negatedCard.tags.some((tag) => excludedTags.includes(tag)) ||
			(excludedTags.includes(Tag.UNTAGGED) && negatedCard.tags.length === 0);
		if (isExcluded) {
			return card;
		}

		return {
			...card,
			negation: {
				id: negatedCard.id,
				title: negatedCard.title,
				description: negatedCard.description,
				timedEvent: negatedCard.tags.includes(Tag.EVENT),
				targetPlayer: negatedCard.tags.includes(Tag.RANDOM_TARGET),
				tags: negatedCard.tags,
				negationId: negatedCard.negationId,
			},
		};
	});
}

/**
 * Fetches the raw card data from the static assets.
 * @returns The cards as they are stored in "cards.json".
 */
async function fetchSourceCards(): Promise<Card[]> {
	const response = await fetch(asset('cards/cards.json'));
	const { cards }: { cards: Card[] } = await response.json();
	return cards;
}

/**
 * Creates the card data for each language, shuffling them with a seeded random generator.
 * @param cardAmount The number of cards to retrieve for each language.
 * @param includedTags - Tags that the card must have at least one of to be included.
 * @param excludedTags - Tags that the card must not have any of to be included.
 * @returns A record of shuffled card data for each language or null if fetching fails.
 */
export async function createCards(
	cardAmount: number,
	includedTags: Tag[],
	excludedTags: Tag[],
): Promise<Record<Language, LanguageData> | null> {
	try {
		const seed = createSeed();
		const shuffledCards = await fetchAndFilterCards(includedTags, excludedTags, seed);

		// Initialize an empty record to store cards per language.
		const languageCards: Record<Language, LanguageData> = {} as Record<Language, LanguageData>;

		// Process all languages.
		Object.values(Language).forEach((lang) => {
			languageCards[lang] = {
				cards: shuffledCards.slice(0, cardAmount).map((card) => toLanguageCard(card, lang)),
				language: lang,
			};
		});
		return languageCards;
	} catch (error) {
		console.error('Failed to create cards:', error);
		return null;
	}
}

/**
 * Fetches, filters and shuffles cards.
 * @param includedTags - Tags that the card must have at least one of to be included.
 * @param excludedTags - Tags that the card must not have any of to be included.
 * @param seed The seed for shuffling.
 * @returns Shuffled and filtered cards.
 */
export async function fetchAndFilterCards(
	includedTags: Tag[],
	excludedTags: Tag[],
	seed: number,
): Promise<Card[]> {
	try {
		const cards = await fetchSourceCards();
		const cardsWithNegations = attachNegations(cards, excludedTags);

		// Filter only cards that contain at least one of the given tags.
		// If "untagged" is selected, include cards with no tags.
		const includedCards = cardsWithNegations.filter(
			(card) =>
				card.tags.some((tag) => includedTags.includes(tag)) ||
				(includedTags.includes(Tag.UNTAGGED) && card.tags.length === 0),
		);

		// Exclude cards that contain at least one of the excluded tags.
		// If "untagged" is exluded, exclude cards without tags.
		const filteredCards = includedCards.filter(
			(card) =>
				!card.tags.some((tag) => excludedTags.includes(tag)) &&
				!(excludedTags.includes(Tag.UNTAGGED) && card.tags.length === 0),
		);

		return seededShuffle(filteredCards, seed);
	} catch (error) {
		console.error(`Failed to fetch cards:`, error);
		return [];
	}
}
