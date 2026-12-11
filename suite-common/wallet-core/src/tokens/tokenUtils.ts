import {
    type TokenDefinition,
    isTokenDefinitionKnown,
    normalizeTokenContract,
} from '@suite-common/token-definitions';
import { type TokenSymbol } from '@suite-common/tokens';
import {
    getNetworkDisplaySymbol,
    getNetworkFeatures,
    getNetworkType,
} from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { isNftMatchesSearch, isNftToken, isTokenMatchesSearch } from '@suite-common/wallet-utils';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import { getLidoDeployment } from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

type GetTokensInput<T extends TokenInfo> = {
    tokens?: T[];
    symbol: NetworkSymbol;
    tokenDefinitions?: TokenDefinition;
    searchQuery?: string;
    isNft?: boolean;
};

export type GetTokensOutputType<T extends TokenInfo = TokenInfo> = {
    shownWithBalance: T[];
    shownWithoutBalance: T[];
    hiddenWithBalance: T[];
    hiddenWithoutBalance: T[];
    unverifiedWithBalance: T[];
    unverifiedWithoutBalance: T[];
};

export const getTokens = <T extends TokenInfo = TokenInfo>({
    tokens = [],
    symbol,
    tokenDefinitions,
    searchQuery,
    isNft = false,
}: GetTokensInput<T>): GetTokensOutputType<T> => {
    const filteredTokens = isNft
        ? tokens.filter(token => isNftToken(token))
        : tokens.filter(token => !isNftToken(token));

    // Stellar trustlines require explicit activation, so unknown tokens cannot be airdropped as spam.
    const hasDefinitions =
        getNetworkType(symbol) !== 'stellar' &&
        getNetworkFeatures(symbol).includes(isNft ? 'nft-definitions' : 'coin-definitions');

    const shownWithBalance: T[] = [];
    const shownWithoutBalance: T[] = [];
    const hiddenWithBalance: T[] = [];
    const hiddenWithoutBalance: T[] = [];
    const unverifiedWithBalance: T[] = [];
    const unverifiedWithoutBalance: T[] = [];

    const normalizeContract = (contract: string) => normalizeTokenContract(symbol, contract);
    const hiddenTokens = new Set(tokenDefinitions?.hide.map(normalizeContract));
    const shownTokens = new Set(tokenDefinitions?.show.map(normalizeContract));

    const lidoWithdrawalQueue = isNft ? getLidoDeployment(symbol)?.withdrawalQueue : undefined;

    filteredTokens.forEach(token => {
        const contract = normalizeContract(token.contract);
        const isLidoWithdrawalNft = token.standard === 'ERC721' && contract === lidoWithdrawalQueue;
        const isKnown =
            isLidoWithdrawalNft ||
            isTokenDefinitionKnown(tokenDefinitions?.data, symbol, token.contract);
        const isHidden = hiddenTokens.has(contract);
        const isShown = shownTokens.has(contract);

        const query = searchQuery ? searchQuery.trim().toLowerCase() : '';

        if (
            searchQuery &&
            !(isNft ? isNftMatchesSearch(token, query) : isTokenMatchesSearch(token, query))
        )
            return;

        const hasBalance =
            new BigNumber(token?.balance || '0').gt(0) ||
            (isNft && (token?.multiTokenValues?.length || token?.ids?.length || 0) > 0);

        const pushToArray = (arrayWithBalance: T[], arrayWithoutBalance: T[]) => {
            if (hasBalance) {
                arrayWithBalance.push(token);
            } else {
                arrayWithoutBalance.push(token);
            }
        };

        if (isShown) {
            pushToArray(shownWithBalance, shownWithoutBalance);
        } else if (hasDefinitions && !isKnown) {
            pushToArray(unverifiedWithBalance, unverifiedWithoutBalance);
        } else if (isHidden) {
            pushToArray(hiddenWithBalance, hiddenWithoutBalance);
        } else {
            pushToArray(shownWithBalance, shownWithoutBalance);
        }
    });

    return {
        shownWithBalance,
        shownWithoutBalance,
        hiddenWithBalance,
        hiddenWithoutBalance,
        unverifiedWithBalance,
        unverifiedWithoutBalance,
    };
};

export const getAccountShownTokens = (
    account: Account,
    tokenDefinitions: TokenDefinition | undefined,
): TokenInfo[] =>
    getTokens({ tokens: account.tokens ?? [], symbol: account.symbol, tokenDefinitions })
        .shownWithBalance;

export const getAccountAnalyticsTokenSymbols = (
    account: Account,
    tokenDefinitions: TokenDefinition | undefined,
): TokenSymbol[] => {
    const { symbol } = account;

    const nativeTokenSymbol = new BigNumber(account.balance).gt(0)
        ? (getNetworkDisplaySymbol(symbol) as TokenSymbol)
        : undefined;

    const tokenSymbols = getAccountShownTokens(account, tokenDefinitions)
        .map(token => token.symbol)
        .filter((tokenSymbol): tokenSymbol is TokenSymbol => !!tokenSymbol);

    return [...new Set(nativeTokenSymbol ? [nativeTokenSymbol, ...tokenSymbols] : tokenSymbols)];
};
