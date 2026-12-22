import { screen } from '@testing-library/react';

import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { ReceiveActivationBanner } from './ReceiveActivationBanner';
import { renderReceiveComponent } from '../mocks/mockReceiveAddressComponent';

const XLM = asNetworkSymbol('xlm');
const XRP = asNetworkSymbol('xrp');
const BTC = asNetworkSymbol('btc');

const ACTIVATION_BANNER = '@wallet/receive/activation-banner';

describe('ReceiveActivationBanner', () => {
    it.each([
        { symbol: XLM, reserve: '10000000', text: 'Send at least 1 XLM to activate this account.' },
        { symbol: XRP, reserve: '1000000', text: 'Send at least 1 XRP to activate this account.' },
    ])('tells how much activates an empty $symbol account', ({ symbol, reserve, text }) => {
        renderReceiveComponent(
            <ReceiveActivationBanner
                account={mockWalletAccount({ symbol, balance: '0' }, { misc: { reserve } })}
            />,
        );

        expect(screen.getByText(text)).toBeInTheDocument();
    });

    it('says nothing once the account holds the coin', () => {
        renderReceiveComponent(
            <ReceiveActivationBanner
                account={mockWalletAccount(
                    { symbol: XLM, balance: '50000000' },
                    { misc: { reserve: '10000000' } },
                )}
            />,
        );

        expect(screen.queryByTestId(ACTIVATION_BANNER)).not.toBeInTheDocument();
    });

    it('says nothing on a network that needs no activation', () => {
        renderReceiveComponent(
            <ReceiveActivationBanner account={mockWalletAccount({ symbol: BTC, balance: '0' })} />,
        );

        expect(screen.queryByTestId(ACTIVATION_BANNER)).not.toBeInTheDocument();
    });
});
