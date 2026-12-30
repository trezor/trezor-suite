import { type ReactNode, useState } from 'react';

import { useDevice } from '@suite/device';
import { openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import {
    type EarnAsset,
    type EarnOpportunity,
    type EarnOpportunityAccount,
    getEarnOpportunityAccounts,
} from '@suite-common/earn';
import {
    getYieldVaultContractAddress,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnSelectAccountModal } from './EarnSelectAccountModal';
import { getEarnRouteParams } from '../../utils/getEarnRouteParams';
import { selectEarnStakingStakedAccounts } from '../staking/earnStakingTableSelectors';

type UseStartEarningResult = {
    accounts: readonly EarnOpportunityAccount[];
    isDisabled: boolean;
    start: () => void;
    /** The account picker while it is open; render it next to the button. */
    accountModal: ReactNode;
};

/** Leads to the opportunity's page: straight, through an account picker, or by adding an account. */
export const useStartEarning = (
    asset: EarnAsset,
    opportunity: EarnOpportunity,
): UseStartEarningResult => {
    const { dispatch } = useServices(injectDispatch);
    const { device } = useDevice();
    const [isSelectingAccount, setIsSelectingAccount] = useState(false);
    const visibleAccounts = useSelector(selectVisibleDeviceAccounts);
    const stakedAccounts = useSelector(selectEarnStakingStakedAccounts);

    const accounts = getEarnOpportunityAccounts({
        opportunity,
        accounts: visibleAccounts,
        stakedAccountKeys: new Set(stakedAccounts.map(({ key }) => key)),
    });

    const openOpportunity = (account: Account) => {
        setIsSelectingAccount(false);

        if (opportunity.kind === 'staking') {
            dispatch(
                goToStakingPositionThunk({
                    accountKey: account.key,
                    productId: opportunity.descriptor.id,
                }),
            );

            return;
        }

        const vaultAddress = getYieldVaultContractAddress(opportunity.vault);

        if (vaultAddress === null) return;

        dispatch(
            gotoThunk({
                routeName: 'earn-yield-vault',
                params: getEarnRouteParams({ account, vaultAddress }),
            }),
        );
    };

    const start = () => {
        const [firstAccount] = accounts;

        if (firstAccount === undefined) {
            if (!device) return;

            dispatch(
                openModal({
                    type: 'add-account',
                    device,
                    symbol: opportunity.networkSymbol,
                    isCoinjoinDisabled: true,
                    isBackClickDisabled: true,
                }),
            );
        } else if (accounts.length === 1) {
            openOpportunity(firstAccount.account);
        } else {
            setIsSelectingAccount(true);
        }
    };

    return {
        accounts,
        isDisabled: accounts.length === 0 && !device?.connected,
        start,
        accountModal: isSelectingAccount ? (
            <EarnSelectAccountModal
                asset={asset}
                accounts={accounts}
                onSelect={openOpportunity}
                onClose={() => setIsSelectingAccount(false)}
            />
        ) : null,
    };
};
