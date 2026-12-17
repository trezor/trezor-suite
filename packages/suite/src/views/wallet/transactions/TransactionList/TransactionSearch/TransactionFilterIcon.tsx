import { Icon, type IconComponent } from '@trezor/components';
import {
    ArrowsLeftRightIcon,
    CalendarBlankIcon,
    ClockIcon,
    CoinsIcon,
    GlobeIcon,
    TagIcon,
    WalletIcon,
} from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';

import {
    type TransactionFilter,
    type TransactionFilterKind,
    type TransactionFilterOption,
} from '#src/utils/wallet/transactionFilters';

const KIND_ICONS: Record<TransactionFilterKind, IconComponent> = {
    account: WalletIcon,
    network: GlobeIcon,
    asset: CoinsIcon,
    type: ArrowsLeftRightIcon,
    status: ClockIcon,
    date: CalendarBlankIcon,
    labelled: TagIcon,
};

export const getTransactionFilterKindIcon = (kind: TransactionFilterKind) => KIND_ICONS[kind];

const ICON_SIZE = 16;

type TransactionFilterIconProps = {
    filter: TransactionFilter;
    /** Names the filter; gives a token without a logo its initial and an account its network. */
    option?: TransactionFilterOption;
};

/** The logo of the network or asset a filter is about, or the icon of its kind. */
export const TransactionFilterIcon = ({ filter, option }: TransactionFilterIconProps) => {
    if (filter.kind === 'network') {
        return <TokenIcon networkSymbol={filter.networkSymbol} size={ICON_SIZE} />;
    }

    if (filter.kind === 'asset') {
        return (
            <TokenIcon
                networkSymbol={filter.networkSymbol}
                contractAddress={filter.contractAddress}
                size={ICON_SIZE}
                // Only the first letter, and no tooltip: a token symbol could carry a link.
                placeholder={option?.label.charAt(0)}
                placeholderWithTooltip={false}
            />
        );
    }

    if (filter.kind === 'account' && option?.networkSymbol !== undefined) {
        return <TokenIcon networkSymbol={option.networkSymbol} size={ICON_SIZE} />;
    }

    return (
        <Icon as={KIND_ICONS[filter.kind]} size={ICON_SIZE} intent="neutral" priority="secondary" />
    );
};
