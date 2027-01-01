import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { getEarnOpportunityAccounts } from './earnAssetAccounts';
import { type EarnOpportunity } from './earnAssets';

const eth = asNetworkSymbol('eth');
const USDC = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';
const USDC_VAULT = '0xde6c23E561F3e55846207EC45A91b777e0F7C889';

const descriptor = mockStakingProductDescriptor();
const staking: EarnOpportunity = {
    kind: 'staking',
    id: descriptor.id,
    networkSymbol: eth,
    rate: 2.92,
    rateKind: 'apy',
    descriptor,
};
const usdcYield: EarnOpportunity = {
    kind: 'yield',
    id: 'usdc-eth',
    networkSymbol: eth,
    rate: 5.42,
    rateKind: 'apy',
    vault: {
        token: { address: USDC.toLowerCase(), symbol: 'USDC' },
        outputToken: { address: USDC_VAULT },
    } as unknown as YieldDtoV2,
};

const createAccount = (
    index: number,
    formattedBalance: string,
    tokens: Record<string, string> = {},
    symbol: NetworkSymbol = eth,
) =>
    mockWalletAccount({
        symbol,
        index,
        descriptor: asAccountDescriptor(`0x${index}`),
        balance: `${Number(formattedBalance) * 1e18}`,
        availableBalance: `${Number(formattedBalance) * 1e18}`,
        formattedBalance,
        tokens: Object.entries(tokens).map(([contract, balance]) =>
            mockAccountToken({ contract, balance }),
        ),
    });

const listAccounts = (...params: Parameters<typeof getEarnOpportunityAccounts>) =>
    getEarnOpportunityAccounts(...params).map(({ account, availableAmount, hasPosition }) => ({
        index: account.index,
        availableAmount,
        hasPosition,
    }));

describe(getEarnOpportunityAccounts.name, () => {
    it('lists the accounts of the network, a staked one first, then by the balance', () => {
        const accounts = [
            createAccount(0, '0.001'),
            createAccount(1, '2'),
            createAccount(2, '5'),
            createAccount(3, '0.5'),
            createAccount(4, '9', {}, asNetworkSymbol('base')),
        ];

        expect(
            listAccounts({
                opportunity: staking,
                accounts,
                stakedAccountKeys: new Set([accounts[3]!.key]),
            }),
        ).toEqual([
            { index: 3, availableAmount: '0.5', hasPosition: true },
            { index: 2, availableAmount: '5', hasPosition: false },
            { index: 1, availableAmount: '2', hasPosition: false },
            { index: 0, availableAmount: '0', hasPosition: false },
        ]);
    });

    it('reads the token balance and the vault shares of a yield account', () => {
        const accounts = [
            createAccount(0, '1', { [USDC]: '1200' }),
            createAccount(1, '1', { [USDC_VAULT]: '640' }),
            createAccount(2, '1'),
        ];

        expect(
            listAccounts({
                opportunity: usdcYield,
                accounts,
                stakedAccountKeys: new Set([accounts[2]!.key]),
            }),
        ).toEqual([
            { index: 1, availableAmount: '0', hasPosition: true },
            { index: 0, availableAmount: '1200', hasPosition: false },
            { index: 2, availableAmount: '0', hasPosition: false },
        ]);
    });
});
