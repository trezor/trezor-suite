import {
    GLOBAL_SEARCH_SECTIONS,
    type GlobalSearchItem,
    type GlobalSearchResultGroup,
    type GlobalSearchSection,
} from './globalSearchTypes';

const MAX_ITEMS_PER_SECTION = 6;
const MIN_IDENTIFIER_QUERY_LENGTH = 6;

const MatchScore = {
    Identifier: 0,
    TitleStart: 1,
    Title: 2,
    Keywords: 3,
} as const;

type MatchScore = (typeof MatchScore)[keyof typeof MatchScore];

type ScoredItem = {
    item: GlobalSearchItem;
    score: MatchScore;
};

const normalize = (text: string) => text.trim().toLowerCase();

// A hexadecimal ID is written with or without the leading 0x, depending on where it was copied from.
const stripHexPrefix = (text: string) => (text.startsWith('0x') ? text.slice(2) : text);

const toWords = (text: string) =>
    text
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter(word => word !== '');

/**
 * Every typed word has to begin a word of the title or of a keyword. Matching inside a word
 * would have "tor" find "History".
 */
const getMatchScore = (item: GlobalSearchItem, query: string): MatchScore | undefined => {
    const identifierQuery = stripHexPrefix(query);
    const hasIdentifierMatch =
        identifierQuery.length >= MIN_IDENTIFIER_QUERY_LENGTH &&
        item.identifiers?.some(identifier =>
            stripHexPrefix(identifier.toLowerCase()).startsWith(identifierQuery),
        );

    if (hasIdentifierMatch) {
        return MatchScore.Identifier;
    }

    const queryWords = toWords(query);
    const titleWords = toWords(item.title);
    const keywordWords = item.keywords?.flatMap(toWords) ?? [];

    const isInTitle = (queryWord: string) => titleWords.some(word => word.startsWith(queryWord));
    const isInKeywords = (queryWord: string) =>
        keywordWords.some(word => word.startsWith(queryWord));

    if (
        queryWords.length === 0 ||
        !queryWords.every(queryWord => isInTitle(queryWord) || isInKeywords(queryWord))
    ) {
        return undefined;
    }

    if (titleWords.join(' ').startsWith(queryWords.join(' '))) {
        return MatchScore.TitleStart;
    }

    return queryWords.every(isInTitle) ? MatchScore.Title : MatchScore.Keywords;
};

const withIdentifierHint = ({ item, score }: ScoredItem): GlobalSearchItem =>
    score === MatchScore.Identifier && item.identifierHint !== undefined
        ? { ...item, hint: { type: 'text', text: item.identifierHint } }
        : item;

const groupBySection = (
    items: readonly GlobalSearchItem[],
    sections: readonly GlobalSearchSection[],
): GlobalSearchResultGroup[] =>
    sections
        .map(section => ({
            section,
            items: items.filter(item => item.section === section).slice(0, MAX_ITEMS_PER_SECTION),
        }))
        .filter(group => group.items.length > 0);

/**
 * Picks the items a query finds and groups them by section. Without a query it returns the
 * suggested items. The section with the closest match comes first.
 */
export const filterGlobalSearchItems = (
    items: readonly GlobalSearchItem[],
    rawQuery: string,
): GlobalSearchResultGroup[] => {
    const query = normalize(rawQuery);

    if (query === '') {
        return groupBySection(
            items.filter(item => item.isSuggested),
            GLOBAL_SEARCH_SECTIONS,
        );
    }

    const scoredItems = items
        .map(item => ({ item, score: getMatchScore(item, query) }))
        .filter((scored): scored is ScoredItem => scored.score !== undefined)
        .toSorted((first, second) => first.score - second.score);

    const bestScoreBySection = new Map<GlobalSearchSection, MatchScore>();
    scoredItems.forEach(({ item, score }) => {
        if (!bestScoreBySection.has(item.section)) {
            bestScoreBySection.set(item.section, score);
        }
    });

    const sections = GLOBAL_SEARCH_SECTIONS.filter(section =>
        bestScoreBySection.has(section),
    ).toSorted(
        (first, second) =>
            (bestScoreBySection.get(first) ?? 0) - (bestScoreBySection.get(second) ?? 0),
    );

    return groupBySection(scoredItems.map(withIdentifierHint), sections);
};
