import { type ReactNode, createContext, useContext } from 'react';
import { useSelector } from 'react-redux';

import { selectIsRegionRestricted } from '@suite/regions';
import {
    type StakingRootState,
    selectStakingPosition,
    selectStakingProvider,
} from '@suite-common/earn-staking';
import {
    type StakingPosition,
    type StakingProductDescriptor,
    type StakingProvider,
} from '@suite-common/earn-staking-common';
import { type Account } from '@suite-common/wallet-types';

type StakingPositionDetailContextType = {
    account: Account;
    descriptor: StakingProductDescriptor;
    position: StakingPosition | null;
    provider: StakingProvider | null;
    isRegionRestricted: boolean;
};

const StakingPositionDetailContext = createContext<StakingPositionDetailContextType | undefined>(
    undefined,
);

interface StakingPositionDetailProviderProps {
    account: Account;
    descriptor: StakingProductDescriptor;
    children: ReactNode;
}

export const StakingPositionDetailProvider = ({
    account,
    descriptor,
    children,
}: StakingPositionDetailProviderProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const position = useSelector((state: StakingRootState) =>
        selectStakingPosition(state, account.key, descriptor.id),
    );

    const provider = useSelector((state: StakingRootState) =>
        selectStakingProvider(state, descriptor.providerId),
    );

    const context = { account, descriptor, position, provider, isRegionRestricted };

    return (
        <StakingPositionDetailContext.Provider value={context}>
            {children}
        </StakingPositionDetailContext.Provider>
    );
};

export const useStakingPositionDetail = () => {
    const context = useContext(StakingPositionDetailContext);

    if (!context) {
        throw new Error(
            'useStakingPositionDetail must be used within a StakingPositionDetailContext',
        );
    }

    return context;
};
