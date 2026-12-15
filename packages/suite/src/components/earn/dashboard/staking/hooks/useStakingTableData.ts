import { type DeviceKey } from '@suite-common/suite-types';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useStakingAccountsVisibility } from './useStakingAccountsVisibility';
import {
    selectEarnStakingActivateSymbols,
    selectEarnStakingAvailableCount,
    selectEarnStakingStakeableAccounts,
    selectEarnStakingStakedAccounts,
    selectEarnStakingUnderfundedAccounts,
} from '../earnStakingTableSelectors';

type UseStakingTableDataResult = {
    displayedAccounts: Account[];
    activateSymbols: readonly NetworkSymbol[];
    isExpandable: boolean;
    isExpanded: boolean;
    toggleExpanded: () => void;
    hasAnyRewardsData: boolean;
    hasStakingPosition: boolean;
    availableStakingCount: number;
};

export const useStakingTableData = (
    deviceKey: DeviceKey | undefined,
): UseStakingTableDataResult => {
    const stakedAccounts = useSelector(state => selectEarnStakingStakedAccounts(state, deviceKey));
    const stakeableAccounts = useSelector(state =>
        selectEarnStakingStakeableAccounts(state, deviceKey),
    );
    const underfundedAccounts = useSelector(state =>
        selectEarnStakingUnderfundedAccounts(state, deviceKey),
    );
    const activateSymbols = useSelector(state =>
        selectEarnStakingActivateSymbols(state, deviceKey),
    );
    const availableStakingCount = useSelector(state =>
        selectEarnStakingAvailableCount(state, deviceKey),
    );

    const visibility = useStakingAccountsVisibility({
        deviceKey,
        stakedAccounts,
        stakeableAccounts,
        underfundedAccounts,
    });

    return {
        ...visibility,
        activateSymbols,
        hasStakingPosition: stakedAccounts.length > 0,
        availableStakingCount,
    };
};
