import { useSelector } from 'react-redux';

import { type Route, gotoThunk } from '@suite/router';
import { selectVisibleDeviceAccounts } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { usePrototypeYieldDeposit } from '@trezor/suite';

// PROTOTYPE: shortcuts from the button prototype page to screens worth reviewing. To add one, add
// an entry below; account pages open on the first visible account of the connected device.

export type SamplePageLink = {
    id: string;
    title: string;
    description: string;
    /** Set when the page cannot be opened right now; shown instead of the description. */
    unavailableReason?: string;
    onOpen: () => void;
};

type AccountRouteName = Extract<
    Route['name'],
    'wallet-index' | 'wallet-details' | 'wallet-send' | 'wallet-receive'
>;

const NO_ACCOUNT_REASON = 'Connect a Trezor and open a wallet to enable this link.';

export const useSamplePageLinks = (): SamplePageLink[] => {
    const { dispatch } = useServices(injectDispatch);
    const accounts = useSelector(selectVisibleDeviceAccounts);
    const account = accounts.find(({ accountType }) => accountType === 'normal') ?? accounts[0];
    const yieldDeposit = usePrototypeYieldDeposit();

    const goToRoute = (routeName: Route['name']) => () => dispatch(gotoThunk({ routeName }));

    const goToAccountRoute = (routeName: AccountRouteName) => () => {
        if (!account) return;

        dispatch(
            gotoThunk({
                routeName,
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );
    };

    const getDepositUnavailableReason = () => {
        if (!account) return NO_ACCOUNT_REASON;
        if (yieldDeposit.isLoading) return 'Looking for an Earn vault for your accounts…';
        if (!yieldDeposit.isAvailable) {
            return 'Needs an account on a network with an Earn vault, for example Ethereum.';
        }

        return undefined;
    };
    const depositUnavailableReason = getDepositUnavailableReason();
    const vaultLabel = yieldDeposit.vaultName ? ` (${yieldDeposit.vaultName})` : '';
    const accountUnavailableReason = account ? undefined : NO_ACCOUNT_REASON;

    return [
        {
            id: 'earn',
            title: 'Earn',
            description: 'Earn dashboard with vault and staking cards.',
            onOpen: goToRoute('suite-earn'),
        },
        {
            id: 'earn-positions',
            title: 'Earn: positions',
            description: 'Your open Earn positions.',
            onOpen: goToRoute('earn-positions'),
        },
        {
            id: 'earn-deposit-step-1',
            title: 'Earn deposit: step 1, amount and approval',
            description: `Start of the deposit flow${vaultLabel}.`,
            unavailableReason: depositUnavailableReason,
            onOpen: () => yieldDeposit.openDepositAtStep('approve'),
        },
        {
            id: 'earn-deposit-step-2',
            title: 'Earn deposit: step 2, deposit',
            description: `Opens the deposit flow already on its second step${vaultLabel}, with an amount of 1 filled in.`,
            unavailableReason: depositUnavailableReason,
            onOpen: () => yieldDeposit.openDepositAtStep('action'),
        },
        {
            id: 'account-overview',
            title: 'Account detail',
            description: 'Account overview with balance and transactions.',
            unavailableReason: accountUnavailableReason,
            onOpen: goToAccountRoute('wallet-index'),
        },
        {
            id: 'account-details',
            title: 'Account details and settings',
            description: 'Account details page with its action buttons.',
            unavailableReason: accountUnavailableReason,
            onOpen: goToAccountRoute('wallet-details'),
        },
        {
            id: 'send',
            title: 'Send form',
            description: 'Send form of the account.',
            unavailableReason: accountUnavailableReason,
            onOpen: goToAccountRoute('wallet-send'),
        },
        {
            id: 'receive',
            title: 'Receive',
            description: 'Receive page of the account.',
            unavailableReason: accountUnavailableReason,
            onOpen: goToAccountRoute('wallet-receive'),
        },
        {
            id: 'swap',
            title: 'Swap',
            description: 'Swap form.',
            onOpen: goToRoute('wallet-trading-exchange'),
        },
        {
            id: 'settings',
            title: 'Settings',
            description: 'General settings.',
            onOpen: goToRoute('settings-index'),
        },
    ];
};
