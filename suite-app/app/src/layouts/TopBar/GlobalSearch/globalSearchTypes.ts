import { type GotoPayload } from '@suite/router';
import { type TokenAddress } from '@suite-common/tokens';
import { type TradingPrefilledFromAccount } from '@suite-common/trading';
import { type Account, type BaseCurrencyAmount } from '@suite-common/wallet-types';
import { type IconComponent } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const GLOBAL_SEARCH_SECTIONS = [
    'pages',
    'actions',
    'assets',
    'accounts',
    'settings',
    'transactions',
] as const;

export type GlobalSearchSection = (typeof GLOBAL_SEARCH_SECTIONS)[number];

export type GlobalSearchTradeType = 'buy' | 'sell' | 'exchange';

export type GlobalSearchIcon =
    | { type: 'icon'; icon: IconComponent }
    | { type: 'asset'; networkSymbol: NetworkSymbol; contractAddress?: TokenAddress };

export type GlobalSearchHint =
    { type: 'text'; text: string } | { type: 'fiat'; amount: BaseCurrencyAmount };

export type GlobalSearchTarget =
    | { type: 'route'; payload: GotoPayload }
    | { type: 'trade'; tradeType: GlobalSearchTradeType; prefill?: TradingPrefilledFromAccount }
    | {
          type: 'transaction';
          txid: string;
          account: Pick<Account, 'descriptor' | 'symbol' | 'deviceState'>;
      };

export type GlobalSearchItem = {
    id: string;
    section: GlobalSearchSection;
    title: string;
    icon: GlobalSearchIcon;
    target: GlobalSearchTarget;
    hint?: GlobalSearchHint;
    /** Extra text the query is matched against, such as a ticker or a network name. */
    keywords?: readonly string[];
    /**
     * Addresses and transaction IDs. They match only a query that is their beginning, so a few
     * typed letters never bring up a row of random hashes.
     */
    identifiers?: readonly string[];
    /** Replaces the hint when the item was found by one of its identifiers. */
    identifierHint?: string;
    /** Listed before anything is typed. */
    isSuggested?: boolean;
};

export type GlobalSearchResultGroup = {
    section: GlobalSearchSection;
    items: readonly GlobalSearchItem[];
};
