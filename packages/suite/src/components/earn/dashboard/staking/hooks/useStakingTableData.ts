import { selectSelectedDeviceKey } from '@suite-common/device';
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

export const useStakingTableData = (): UseStakingTableDataResult => {
    const stakedAccounts = useSelector(state =>
        selectEarnStakingStakedAccounts(state, selectSelectedDeviceKey(state)),
    );
    const stakeableAccounts = useSelector(state =>
        selectEarnStakingStakeableAccounts(state, selectSelectedDeviceKey(state)),
    );
    const underfundedAccounts = useSelector(state =>
        selectEarnStakingUnderfundedAccounts(state, selectSelectedDeviceKey(state)),
    );
    const activateSymbols = useSelector(state =>
        selectEarnStakingActivateSymbols(state, selectSelectedDeviceKey(state)),
    );
    const availableStakingCount = useSelector(state =>
        selectEarnStakingAvailableCount(state, selectSelectedDeviceKey(state)),
    );

    const visibility = useStakingAccountsVisibility({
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
