import { AssetFiatValue, AssetIcon } from '@suite/assets';
import { Translation } from '@suite/intl';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Icon, type IconComponent } from '@trezor/components';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    ArrowsLeftRightIcon,
    ClockCounterClockwiseIcon,
    FileIcon,
    GearSixIcon,
    LightbulbIcon,
    PlusIcon,
} from '@trezor/icons';
import { exhaustive } from '@trezor/type-utils';
import { type BigNumber } from '@trezor/utils';

import { GlobalSearchRowLayout } from './GlobalSearchRowLayout';
import { SearchCommandTitle } from './SearchCommandTitle';
import { type SearchActionKind, type SearchResult } from './globalSearchTypes';
import { type SearchCommand } from './searchCommandTypes';
import { MultichainAccountTile } from '../common/MultichainAccountTile';

const ACTION_ICONS: Record<SearchActionKind, IconComponent> = {
    receive: ArrowDownIcon,
    'new-account': PlusIcon,
};

const COMMAND_ICONS: Record<SearchCommand['type'], IconComponent> = {
    move: ArrowsLeftRightIcon,
    send: ArrowUpIcon,
    receive: ArrowDownIcon,
    'send-to-address': ArrowUpIcon,
};

const ICON_SIZE = 32;

type GlobalSearchResultRowProps = {
    result: SearchResult;
    optionId: string;
    isSelected: boolean;
    onClick: () => void;
    onPointerMove: () => void;
};

const getFiatValue = (fiatValue: BigNumber | undefined) =>
    fiatValue === undefined ? undefined : (
        <AssetFiatValue amount={asBaseCurrencyAmount(fiatValue)} />
    );

export const GlobalSearchResultRow = ({ result, ...layoutProps }: GlobalSearchResultRowProps) => {
    switch (result.kind) {
        case 'recent':
            return (
                <GlobalSearchRowLayout
                    {...layoutProps}
                    icon={
                        <Icon
                            as={ClockCounterClockwiseIcon}
                            size={20}
                            intent="neutral"
                            priority="secondary"
                        />
                    }
                    title={result.query}
                />
            );
        case 'hint':
            return (
                <GlobalSearchRowLayout
                    {...layoutProps}
                    icon={
                        <Icon as={LightbulbIcon} size={20} intent="neutral" priority="secondary" />
                    }
                    title={result.query}
                />
            );
        case 'asset': {
            const { asset, holder } = result;
            const onlyHolder =
                holder ?? (asset.holders.length === 1 ? asset.holders[0] : undefined);

            return (
                <GlobalSearchRowLayout
                    {...layoutProps}
                    icon={
                        <AssetIcon
                            networkSymbol={asset.networkSymbol}
                            contractAddress={asset.contractAddress}
                            size={ICON_SIZE}
                        />
                    }
                    title={asset.name}
                    subtitle={
                        <>
                            {asset.symbol} · {asset.networkName} ·{' '}
                            {onlyHolder === undefined ? (
                                <Translation
                                    id="TR_NS_SEARCH_ACCOUNT_COUNT"
                                    values={{ count: asset.holders.length }}
                                />
                            ) : (
                                onlyHolder.accountName
                            )}
                        </>
                    }
                    value={getFiatValue(asset.fiatValue)}
                />
            );
        }
        case 'account':
            return (
                <GlobalSearchRowLayout
                    {...layoutProps}
                    icon={
                        <MultichainAccountTile
                            icon={result.icon}
                            colour={result.colour}
                            size={ICON_SIZE}
                        />
                    }
                    title={result.name}
                    value={getFiatValue(result.fiatValue)}
                />
            );
        case 'page':
            return (
                <GlobalSearchRowLayout
                    {...layoutProps}
                    icon={
                        <Icon
                            as={result.subtitle === undefined ? FileIcon : GearSixIcon}
                            size={20}
                            intent="neutral"
                            priority="secondary"
                        />
                    }
                    title={result.title}
                    subtitle={result.subtitle}
                />
            );
        case 'action':
            return (
                <GlobalSearchRowLayout
                    {...layoutProps}
                    icon={
                        <Icon
                            as={ACTION_ICONS[result.action]}
                            size={20}
                            intent="neutral"
                            priority="secondary"
                        />
                    }
                    title={result.title}
                    subtitle={result.subtitle}
                />
            );
        case 'command': {
            const { command } = result;

            return (
                <GlobalSearchRowLayout
                    {...layoutProps}
                    icon={
                        <Icon
                            as={COMMAND_ICONS[command.type]}
                            size={20}
                            intent="neutral"
                            priority="secondary"
                        />
                    }
                    title={<SearchCommandTitle command={command} />}
                    subtitle={
                        command.type === 'send-to-address' ? undefined : command.asset?.networkName
                    }
                />
            );
        }
        default:
            return exhaustive(result);
    }
};
