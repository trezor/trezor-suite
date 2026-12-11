import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import { getExplorerUrl } from '@suite-common/wallet-config/src/getExplorerUrls';
import { explorerInitialState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type TokenTransfer } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { FormattedNftAmount } from './FormattedNftAmount';
import { type MockSuiteState, mockInitialAppState } from '../../../mocks/mockInitialAppState';

const polSymbol = asNetworkSymbol('pol');
const ethereumAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor('ethDescriptor'),
});

const nftTransfer: TokenTransfer = {
    type: 'sent',
    standard: 'ERC721',
    contract: '0xnftcontract',
    from: '0xsender',
    to: '0xrecipient',
    amount: '1234',
    symbol: 'NFT',
    decimals: 0,
};

const getInitialState = (): MockSuiteState => ({
    ...mockInitialAppState,
    wallet: {
        ...mockInitialAppState.wallet,
        explorer: explorerInitialState,
        selectedAccount: {
            status: 'loaded',
            account: ethereumAccount,
            network: getNetwork(ethereumAccount.symbol),
            params: undefined,
        },
    },
});

describe('FormattedNftAmount', () => {
    it('opens a token in the explorer of its own network, not of the selected account', () => {
        const { services } = createTestCompositionRoot<void, MockSuiteState>({
            preloadedState: getInitialState(),
        });

        renderWithProviders(
            services,
            <FormattedNftAmount transfer={nftTransfer} networkSymbol={polSymbol} isWithLink />,
        );

        const polygonNftUrl = getExplorerUrl(explorerInitialState[polSymbol]?.default, 'nft');
        const ethereumNftUrl = getExplorerUrl(
            explorerInitialState[ethereumAccount.symbol]?.default,
            'nft',
        );

        expect(polygonNftUrl).not.toBe(ethereumNftUrl);
        expect(screen.getByRole('link')).toHaveAttribute(
            'href',
            `${polygonNftUrl}${nftTransfer.contract}/${nftTransfer.amount}`,
        );
    });
});
