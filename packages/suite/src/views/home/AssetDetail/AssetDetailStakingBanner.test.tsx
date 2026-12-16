import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { getWalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';

import {
    ADA,
    DEVICE_STATE,
    ZERO_BALANCES,
    adaEverstakeProduct,
    amount,
    createStakingTestState,
    mockPosition,
    renderStakingTestComponent,
} from '#src/components/earn/staking/stakingTestState';

import { AssetDetailStakingBanner } from './AssetDetailStakingBanner';

const ADA_ASSET_KEY = getWalletAssetKey({ deviceState: DEVICE_STATE, networkSymbol: ADA });

const EXPLORE_STAKING = messages.TR_STAKING_BANNER_DETAIL_EXPLORE_STAKING.defaultMessage;

const mockAdaAccount = (name: string): Account =>
    mockWalletAccount({
        symbol: ADA,
        descriptor: asAccountDescriptor(name),
        formattedBalance: '100',
        availableBalance: '100000000',
    });

const idleAccount = mockAdaAccount('idle');
const stakingAccount = mockAdaAccount('staking');

type RenderParams = {
    accounts: Account[];
    stakingAccounts?: Account[];
};

const renderBanner = ({ accounts, stakingAccounts = [] }: RenderParams) => {
    const state = createStakingTestState({
        accounts,
        positions: Object.fromEntries(
            stakingAccounts.map(account => [
                account.key,
                [
                    mockPosition(adaEverstakeProduct.id, {
                        balances: { ...ZERO_BALANCES, staked: amount('50000000') },
                        operations: ['unstake', 'claim', 'vote'],
                    }),
                ],
            ]),
        ),
    });

    renderStakingTestComponent(<AssetDetailStakingBanner assetKey={ADA_ASSET_KEY} />, {
        state: {
            ...state,
            wallet: {
                ...state.wallet,
                settings: { ...state.wallet.settings, enabledNetworks: [ADA] },
            },
        },
    });
};

describe('the staking promo on the asset screen', () => {
    it('promotes staking while no account of the asset stakes', () => {
        renderBanner({ accounts: [idleAccount] });

        expect(screen.getByText(EXPLORE_STAKING)).toBeInTheDocument();
    });

    it('stays hidden once one of the accounts stakes, though another does not', () => {
        renderBanner({
            accounts: [idleAccount, stakingAccount],
            stakingAccounts: [stakingAccount],
        });

        expect(screen.queryByText(EXPLORE_STAKING)).not.toBeInTheDocument();
    });
});
