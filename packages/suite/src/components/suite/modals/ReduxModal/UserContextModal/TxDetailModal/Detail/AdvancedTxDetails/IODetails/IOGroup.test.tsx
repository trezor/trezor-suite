import '@suite-common/test-utils/globalOverrides';

import { screen, within } from '@testing-library/react';

import { messages } from '@suite/intl';
import { initialMetadataState } from '@suite/metadata';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import { getExplorerUrl } from '@suite-common/wallet-config/src/getExplorerUrls';
import { explorerInitialState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { type IODetailsType } from './IODetailsType';
import { IOGroup } from './IOGroup';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../../../../mocks/mockInitialAppState';

const bitcoinAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('btcDescriptor'),
});
const ethereumAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor('ethDescriptor'),
});

const bitcoinTransaction = {
    symbol: bitcoinAccount.symbol,
    descriptor: bitcoinAccount.descriptor,
    deviceState: bitcoinAccount.deviceState,
    txid: 'bitcoin-txid',
} as WalletAccountTransaction;

const inputAddress = 'bc1qtestinputaddress';
const inputs: IODetailsType[] = [{ addresses: [inputAddress] } as IODetailsType];

const getInitialState = (): MockSuiteState => ({
    ...mockInitialAppState,
    metadata: initialMetadataState,
    wallet: {
        ...mockInitialAppState.wallet,
        accounts: [bitcoinAccount, ethereumAccount],
        explorer: explorerInitialState,
        selectedAccount: {
            status: 'loaded',
            account: ethereumAccount,
            network: getNetwork(ethereumAccount.symbol),
            params: undefined,
        },
    },
});

const RECEIVE_ADDRESS = 'bc1qrk4w7l2m3p8s0zjh6u9fd5x2ne7cq4ty8gva3k';
const CHANGE_ADDRESS = 'bc1q8m2c5h7x0w3k9fz4lq6dn2s8vr5ea7tj3gyk0u';
const EXTERNAL_ADDRESS = 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh';

const getAccountAddress = (address: string, path: string) => ({
    address,
    path,
    transfers: 1,
    balance: '0',
    sent: '0',
    received: '0',
});

const bitcoinAccountWithAddresses = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('btcDescriptorWithAddresses'),
    addresses: {
        used: [getAccountAddress(RECEIVE_ADDRESS, "m/84'/0'/0'/0/0")],
        unused: [],
        change: [getAccountAddress(CHANGE_ADDRESS, "m/84'/0'/0'/1/0")],
    },
});

const sentTransaction = {
    symbol: bitcoinAccountWithAddresses.symbol,
    descriptor: bitcoinAccountWithAddresses.descriptor,
    deviceState: bitcoinAccountWithAddresses.deviceState,
    txid: 'bitcoin-sent-txid',
} as WalletAccountTransaction;

const outputs: IODetailsType[] = [
    { n: 0, addresses: [CHANGE_ADDRESS], value: '4998000', isAddress: true },
    { n: 1, addresses: [EXTERNAL_ADDRESS], value: '5000000', isAddress: true },
    { n: 2, addresses: [RECEIVE_ADDRESS], value: '1000000', isAddress: true },
];

// An address is rendered in chunks of four characters.
const getTextWithoutSpaces = (element: HTMLElement) => element.textContent?.replace(/\s/g, '');

const renderOutputs = () => {
    const state = getInitialState();
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            ...state,
            wallet: {
                ...state.wallet,
                accounts: [...state.wallet.accounts, bitcoinAccountWithAddresses],
            },
        },
    });

    renderWithProviders(
        services,
        <IOGroup tx={sentTransaction} inputs={[]} outputs={outputs} isUtxoBased />,
    );
};

describe('IOGroup', () => {
    it('lists the outputs on the change chain in a group of their own, after the other outputs', () => {
        renderOutputs();

        const outputGroup = screen.getByTestId('@tx-detail/io/outputs');
        const changeGroup = screen.getByTestId('@tx-detail/io/change');

        expect(
            within(outputGroup).getByText(messages.TR_OUTPUTS.defaultMessage),
        ).toBeInTheDocument();
        // An output to the account itself shows its address in full.
        expect(getTextWithoutSpaces(outputGroup)).toContain(RECEIVE_ADDRESS);
        expect(getTextWithoutSpaces(outputGroup)).not.toContain(CHANGE_ADDRESS);
        expect(within(outputGroup).getAllByRole('link')).toHaveLength(2);

        expect(
            within(changeGroup).getByText(messages.TR_TX_CHANGE_OUTPUTS.defaultMessage),
        ).toBeInTheDocument();
        expect(getTextWithoutSpaces(changeGroup)).toContain(CHANGE_ADDRESS);
        expect(changeGroup).toHaveTextContent('0.04998');
        expect(within(changeGroup).getAllByRole('link')).toHaveLength(1);
        expect(outputGroup.compareDocumentPosition(changeGroup)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
    });

    it('has no change group for an account without a change chain', () => {
        const { services } = createTestCompositionRoot<void, MockSuiteState>({
            preloadedState: getInitialState(),
        });

        renderWithProviders(
            services,
            <IOGroup tx={bitcoinTransaction} inputs={[]} outputs={outputs} isUtxoBased />,
        );

        expect(
            within(screen.getByTestId('@tx-detail/io/outputs')).getAllByRole('link'),
        ).toHaveLength(outputs.length);
        expect(screen.queryByTestId('@tx-detail/io/change')).not.toBeInTheDocument();
    });

    it('opens an address in the explorer of the transaction network, not of the selected account', () => {
        const { services } = createTestCompositionRoot<void, MockSuiteState>({
            preloadedState: getInitialState(),
        });

        renderWithProviders(
            services,
            <IOGroup tx={bitcoinTransaction} inputs={inputs} outputs={[]} />,
        );

        const bitcoinAddressUrl = getExplorerUrl(
            explorerInitialState[bitcoinAccount.symbol]?.default,
            'address',
        );
        const ethereumAddressUrl = getExplorerUrl(
            explorerInitialState[ethereumAccount.symbol]?.default,
            'address',
        );

        expect(bitcoinAddressUrl).not.toBe(ethereumAddressUrl);
        expect(screen.getByRole('link')).toHaveAttribute(
            'href',
            `${bitcoinAddressUrl}${inputAddress}`,
        );
    });
});
