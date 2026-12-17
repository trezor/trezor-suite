import { type TransactionDisplayIcon } from '@suite-common/wallet-core';
import { type IconComponent } from '@trezor/components';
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

const TRANSACTION_DISPLAY_ICONS: Record<TransactionDisplayIcon, IconComponent> = {
    arrowDown: ArrowDownIcon,
    arrowUp: ArrowUpIcon,
    arrowURightDown: ArrowURightDownIcon,
    arrowsDownUp: ArrowsDownUpIcon,
    piggyBank: PiggyBankIcon,
    fileCode: FileCodeIcon,
    shuffle: ShuffleIcon,
    questionSimple: QuestionSimpleIcon,
    x: XIcon,
    ghost: GhostIcon,
};

/** The glyph of an icon name the transaction classifier (`getTransactionDisplay`) returns. */
export const getTransactionDisplayIconComponent = (icon: TransactionDisplayIcon): IconComponent =>
    TRANSACTION_DISPLAY_ICONS[icon];
