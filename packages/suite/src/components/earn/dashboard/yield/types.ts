import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { type TokenInfoBranded, type TokenSymbol } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type YieldAccountOpportunity = {
    key: string;
    account?: Account;
    networkSymbol: NetworkSymbol;
    vault: YieldDtoV2;
    matchedInputToken: TokenInfoBranded | undefined;
    hasVaultPosition: boolean;
    hasRewardsData: boolean;
    depositedAmount: string;
    additionalDepositAmount: string;
    depositedSymbol: TokenSymbol;
    depositedContractAddress: string | null;
    depositedDecimals: number;
    apyPercentage: number | null;
};

export type YieldInactiveVaultOpportunity = Pick<
    YieldAccountOpportunity,
    'key' | 'networkSymbol' | 'vault' | 'apyPercentage'
>;

export type YieldOpportunityData = Pick<
    YieldAccountOpportunity,
    | 'matchedInputToken'
    | 'hasVaultPosition'
    | 'hasRewardsData'
    | 'depositedAmount'
    | 'additionalDepositAmount'
    | 'depositedSymbol'
    | 'depositedContractAddress'
    | 'depositedDecimals'
>;
