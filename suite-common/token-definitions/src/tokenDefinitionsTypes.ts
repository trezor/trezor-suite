import { type TokenInfo } from '@trezor/blockchain-link-types';
import { type Getter } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import type { PartialRecord } from '@trezor/type-utils';

export type SimpleTokenStructure = string[];

/**
 * Every token CoinGecko lists on a supported platform, ranked by market cap in USD. A token
 * without a market cap is kept with a market cap of 0 and sorts last. Published as one file next
 * to the per-platform definitions.
 */
export type RankedTokenStructure = {
    assetPlatformId: string;
    address: string;
    symbol: string;
    name: string;
    marketCap: number;
}[];

export interface AdvancedTokenStructure {
    [contractAddress: string]: {
        symbol: string;
        name: string;
        home_domain?: string;
        rating?: number;
    };
}

export type TokenStructure = SimpleTokenStructure | RankedTokenStructure | AdvancedTokenStructure;

export enum TokenStructureType {
    SIMPLE = 'simple',
    ADVANCED = 'advanced',
}

export enum DefinitionType {
    NFT = 'nft',
    COIN = 'coin',
}

export enum TokenManagementAction {
    HIDE = 'hide',
    SHOW = 'show',
}

export type TokenDefinitionsState = PartialRecord<NetworkSymbol, TokenDefinitions>;

export type TokenDefinitionsRootState = { tokenDefinitions: TokenDefinitionsState };

/**
 * The only part of the state the coin definition lookups read.
 */
export type CoinDefinitionsDataRootState = {
    tokenDefinitions: PartialRecord<NetworkSymbol, { coin?: Pick<TokenDefinition, 'data'> }>;
};

export type GetTokenDefinitionsEnabledNetworksDep = {
    getTokenDefinitionsEnabledNetworks: Getter<[], NetworkSymbol[]>;
};

export type TokenDefinition = {
    error: boolean;
    data?: SimpleTokenStructure;
    isLoading: boolean;
    hide: SimpleTokenStructure;
    show: SimpleTokenStructure;
};

export type TokenDefinitions = {
    [DefinitionType.COIN]?: TokenDefinition;
    [DefinitionType.NFT]?: TokenDefinition;
};

export type TokenManagementStorage = { key: string; value: SimpleTokenStructure };

export type { TokenInfo };
