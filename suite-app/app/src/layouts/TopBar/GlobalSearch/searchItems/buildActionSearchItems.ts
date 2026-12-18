import { type TranslationFunction } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { type GotoPayload } from '@suite/router';
import { type SuiteSettingsRootState } from '@suite/settings';
import {
    type DeviceRootState,
    selectHasBitcoinOnlyFirmware,
    selectIsAnyDeviceSelected,
} from '@suite-common/device';
import { type MessageSystemRootState } from '@suite-common/message-system';
import { getCryptoId } from '@suite-common/trading';
import { type GlobalSendReceiveType } from '@suite-common/wallet-types';
import { ArrowDownIcon, ArrowUpIcon, MinusIcon, PlusIcon, RepeatIcon } from '@trezor/icons';

import { type GlobalSearchItem, type GlobalSearchTradeType } from '../globalSearchTypes';
import { type OwnedSearchAsset } from './getOwnedSearchAssets';

export type ActionSearchItemsState = DeviceRootState &
    MessageSystemRootState &
    SuiteSettingsRootState;

type BuildActionSearchItemsParams = {
    state: ActionSearchItemsState;
    ownedAssets: readonly OwnedSearchAsset[];
    translationString: TranslationFunction;
};

type TransferType = NonNullable<GlobalSendReceiveType>;

const TRANSFER_ICONS = { send: ArrowUpIcon, receive: ArrowDownIcon } as const;
const TRANSFER_TITLES = { send: 'TR_NAV_SEND', receive: 'TR_NAV_RECEIVE' } as const;
const TRANSFER_ROUTES = { send: 'wallet-send', receive: 'wallet-receive' } as const;
const TRANSFER_KEYWORDS = {
    send: ['transfer', 'pay', 'withdraw'],
    receive: ['deposit', 'address', 'qr'],
} as const;

const TRADE_ICONS = { buy: PlusIcon, sell: MinusIcon, exchange: RepeatIcon } as const;
const TRADE_TITLES = {
    buy: 'TR_BUY',
    sell: 'TR_GLOBAL_SEARCH_ACTION_SELL',
    exchange: 'TR_TRADING_SWAP',
} as const;
const TRADE_KEYWORDS = {
    buy: ['purchase', 'trade'],
    sell: ['cash out', 'trade'],
    exchange: ['exchange', 'convert', 'trade'],
} as const;

/**
 * An asset held on one account opens that account's form straight away. With more accounts the
 * flow starts on Home, narrowed to the asset's network, where the account is picked.
 */
const getAssetTransferRoute = (type: TransferType, asset: OwnedSearchAsset): GotoPayload => {
    const [onlyAccount] = asset.accounts.length === 1 ? asset.accounts : [];

    return onlyAccount === undefined
        ? { routeName: 'suite-index', params: { modal: type, networkSymbol: asset.networkSymbol } }
        : {
              routeName: TRANSFER_ROUTES[type],
              params: {
                  symbol: onlyAccount.symbol,
                  accountIndex: onlyAccount.index,
                  accountType: onlyAccount.accountType,
              },
          };
};

export const buildActionSearchItems = ({
    state,
    ownedAssets,
    translationString,
}: BuildActionSearchItemsParams): GlobalSearchItem[] => {
    if (!selectIsAnyDeviceSelected(state)) {
        return [];
    }

    const isRegionRestricted = selectIsRegionRestricted(state);
    const isBitcoinOnly = selectHasBitcoinOnlyFirmware(state);
    const transferTypes: TransferType[] = ['send', 'receive'];
    const tradeTypes: GlobalSearchTradeType[] = isRegionRestricted
        ? []
        : ['buy', 'sell', ...(isBitcoinOnly ? [] : (['exchange'] as const))];

    const transfers = transferTypes.map((type): GlobalSearchItem => ({
        id: `action:${type}`,
        section: 'actions',
        title: translationString(TRANSFER_TITLES[type]),
        keywords: TRANSFER_KEYWORDS[type],
        icon: { type: 'icon', icon: TRANSFER_ICONS[type] },
        target: {
            type: 'route',
            payload: { routeName: 'suite-index', params: { modal: type } },
        },
    }));

    // Swap as a whole is listed among the pages, so only buying and selling are repeated here.
    const trades = tradeTypes
        .filter(tradeType => tradeType !== 'exchange')
        .map((tradeType): GlobalSearchItem => ({
            id: `action:${tradeType}`,
            section: 'actions',
            title: translationString(TRADE_TITLES[tradeType]),
            keywords: TRADE_KEYWORDS[tradeType],
            icon: { type: 'icon', icon: TRADE_ICONS[tradeType] },
            target: { type: 'trade', tradeType },
        }));

    const assetActions = ownedAssets.flatMap(asset => {
        const [firstAccount] = asset.accounts;
        const keywords = [asset.ticker, asset.networkName];

        const assetTransfers = transferTypes.map((type): GlobalSearchItem => ({
            id: `action:${type}:${asset.assetKey}`,
            section: 'actions',
            title: translationString('TR_GLOBAL_SEARCH_ACTION_WITH_ASSET', {
                action: translationString(TRANSFER_TITLES[type]),
                asset: asset.name,
            }),
            hint: { type: 'text', text: asset.ticker },
            keywords: [...keywords, ...TRANSFER_KEYWORDS[type]],
            icon: { type: 'icon', icon: TRANSFER_ICONS[type] },
            target: { type: 'route', payload: getAssetTransferRoute(type, asset) },
        }));

        const assetTrades =
            asset.isTestnet || firstAccount === undefined
                ? []
                : tradeTypes.map((tradeType): GlobalSearchItem => ({
                      id: `action:${tradeType}:${asset.assetKey}`,
                      section: 'actions',
                      title: translationString('TR_GLOBAL_SEARCH_ACTION_WITH_ASSET', {
                          action: translationString(TRADE_TITLES[tradeType]),
                          asset: asset.name,
                      }),
                      hint: { type: 'text', text: asset.ticker },
                      keywords: [...keywords, ...TRADE_KEYWORDS[tradeType]],
                      icon: { type: 'icon', icon: TRADE_ICONS[tradeType] },
                      target: {
                          type: 'trade',
                          tradeType,
                          prefill: {
                              cryptoId: getCryptoId(asset.networkSymbol, asset.contractAddress),
                              key: firstAccount.key,
                          },
                      },
                  }));

        return [...assetTransfers, ...assetTrades];
    });

    return [...transfers, ...trades, ...assetActions];
};
