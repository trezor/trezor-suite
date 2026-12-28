import { type TranslationKey } from '@suite/intl';

import { type MultichainAccountIcon } from '../multichainAccounts/multichainAccountTypes';

/** What a screen reader says for each icon choice, in place of the icon's internal key. */
export const MULTICHAIN_ACCOUNT_ICON_LABELS: Record<MultichainAccountIcon, TranslationKey> = {
    wallet: 'TR_NS_ICON_WALLET',
    piggyBank: 'TR_NS_ICON_PIGGY_BANK',
    chartLine: 'TR_NS_ICON_CHART',
    briefcase: 'TR_NS_ICON_BRIEFCASE',
    house: 'TR_NS_ICON_HOUSE',
    gift: 'TR_NS_ICON_GIFT',
    star: 'TR_NS_ICON_STAR',
    lock: 'TR_NS_ICON_LOCK',
};

const COLOUR_LABELS = new Map<string, TranslationKey>([
    ['#0F6148', 'TR_NS_COLOUR_GREEN'],
    ['#2A6FDB', 'TR_NS_COLOUR_BLUE'],
    ['#8247E5', 'TR_NS_COLOUR_PURPLE'],
    ['#C2410C', 'TR_NS_COLOUR_ORANGE'],
    ['#B4236A', 'TR_NS_COLOUR_PINK'],
    ['#0E7490', 'TR_NS_COLOUR_TEAL'],
    ['#4D7C0F', 'TR_NS_COLOUR_OLIVE'],
    ['#52525B', 'TR_NS_COLOUR_GREY'],
]);

/** The name of a tile colour. A colour outside the fixed set has none. */
export const getMultichainAccountColourLabel = (colour: string): TranslationKey | undefined =>
    COLOUR_LABELS.get(colour);
