import { type TransactionDisplayIcon } from '@suite-common/wallet-core';
import {
    ArrowDownIcon,
    ArrowURightDownIcon,
    ArrowUpIcon,
    ArrowsDownUpIcon,
    FileCodeIcon,
    GhostIcon,
    PiggyBankIcon,
    QuestionSimpleIcon,
    ShuffleIcon,
    XIcon,
} from '@trezor/icons';

import { getTransactionDisplayIconComponent } from './transactionIconUtils';

describe(getTransactionDisplayIconComponent.name, () => {
    it.each<[TransactionDisplayIcon, unknown]>([
        ['arrowDown', ArrowDownIcon],
        ['arrowUp', ArrowUpIcon],
        ['arrowURightDown', ArrowURightDownIcon],
        ['arrowsDownUp', ArrowsDownUpIcon],
        ['piggyBank', PiggyBankIcon],
        ['fileCode', FileCodeIcon],
        ['shuffle', ShuffleIcon],
        ['questionSimple', QuestionSimpleIcon],
        ['x', XIcon],
        ['ghost', GhostIcon],
    ])('maps %s to its glyph', (icon, expectedComponent) => {
        expect(getTransactionDisplayIconComponent(icon)).toBe(expectedComponent);
    });
});
