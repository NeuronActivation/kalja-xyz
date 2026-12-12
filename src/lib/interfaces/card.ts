import { Tag } from '#lib/constants/tag.ts';

/** Base interface for both Card and LanguageSpecificCard. */
interface BaseCard {
	/** The unique identifier for the card. */
	id: number;

	/** Whether the challenge lasts for the duration of the round. */
	timedEvent: boolean;

	/** Whether the card targets a specific player. */
	targetPlayer: boolean;

	/** Tags for the card. */
	tags: Tag[];

	/** The id of the card that is the practical negation of this card, if any. */
	negationId?: number;
}

/** Represents localized text for a card in multiple languages. */
interface LocalizedText {
	en: string;
	fi: string;
}

/** A non-localized card that can be shown as the negation of another card. */
interface CardNegation extends BaseCard {
	/** The title or name of the card. */
	title: LocalizedText;

	/** A description explaining the card's challenge. */
	description: LocalizedText;
}

/** Data structure corresponding to "cards.json". */
export interface Card extends BaseCard {
	/** The title or name of the card. */
	title: LocalizedText;

	/** A description explaining the card's challenge. */
	description: LocalizedText;

	/** The card that this card can be negated into, if one exists. */
	negation?: CardNegation;
}

/** Language specific card data. */
export interface LanguageSpecificCard extends BaseCard {
	/** The title or name of the card. */
	title: string;

	/** A description explaining the card's challenge. */
	description: string;

	/** The card that this card can be negated into, if one exists. */
	negation?: LanguageSpecificCard;
}
