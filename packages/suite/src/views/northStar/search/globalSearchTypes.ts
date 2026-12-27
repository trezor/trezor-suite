import { type AnchorType, type Route } from '@suite/router';
import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type BigNumber } from '@trezor/utils';

import { type SearchCommand } from './searchCommandTypes';
import {
    type MultichainAccountIcon,
    type MultichainAccountId,
} from '../multichainAccounts/multichainAccountTypes';

export type SearchAssetHolder = {
    multichainAccountId: MultichainAccountId;
    accountName: string;
};

/** One asset on one network, added up over every account that holds it. */
export type SearchAsset = {
    id: string;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    name: string;
    symbol: string;
    networkName: string;
    /** Undefined when Suite has no rate for the asset. */
    fiatValue: BigNumber | undefined;
    holders: SearchAssetHolder[];
};

export type SearchAccount = {
    multichainAccountId: MultichainAccountId;
    name: string;
    icon: MultichainAccountIcon;
    colour: string;
    fiatValue: BigNumber;
};

export type SearchPage = {
    routeName: Route['name'];
    title: string;
    /** Names where a setting lives, such as "Settings · Device". */
    subtitle?: string;
    /** One setting on the page, which the page scrolls to and highlights. */
    anchor?: AnchorType;
};

export type SearchActionKind = 'receive' | 'new-account';

export type SearchAction = {
    action: SearchActionKind;
    title: string;
    subtitle?: string;
};

/** An address of the wallet's own, and the account whose coin it receives. */
export type OwnAddress = {
    address: string;
    multichainAccountId: MultichainAccountId;
    networkSymbol: NetworkSymbol;
};

export type SearchResult =
    | { kind: 'recent'; id: string; query: string }
    /** An example command. Choosing it writes it into the field; it starts nothing by itself. */
    | { kind: 'hint'; id: string; query: string }
    | {
          kind: 'asset';
          id: string;
          asset: SearchAsset;
          /** Set when the search led to one account only, as a pasted address does. */
          holder?: SearchAssetHolder;
      }
    | ({ kind: 'account'; id: string } & SearchAccount)
    | ({ kind: 'page'; id: string } & SearchPage)
    | ({ kind: 'action'; id: string } & SearchAction)
    | { kind: 'command'; id: string; command: SearchCommand };

export type SearchGroupId = 'recent' | 'assets' | 'accounts' | 'pages' | 'actions' | 'hints';

export type SearchGroup = {
    id: SearchGroupId;
    results: SearchResult[];
};
