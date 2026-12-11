import { useSelector } from 'react-redux';

import type {
    StakingAmountBounds,
    StakingOperation,
    StakingOperationOptions,
    StakingProductId,
} from '@suite-common/earn-staking-common';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import type { AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';

import { injectStakingProductRepository } from '../repository/createStakingProductRepository';
import type { StakingRootState } from '../state/stakingReducer';
import { selectStakingPosition, selectStakingProductDescriptor } from '../state/stakingSelectors';

const NO_OPTIONS: StakingOperationOptions = {};

export type UseStakingAmountBoundsParams = {
    accountKey: AccountKey;
    productId: StakingProductId | null;
    operation: StakingOperation;
    options?: StakingOperationOptions;
};

export const useStakingAmountBounds = ({
    accountKey,
    productId,
    operation,
    options = NO_OPTIONS,
}: UseStakingAmountBoundsParams): StakingAmountBounds | null => {
    const { stakingProductRepository } = useServices(injectStakingProductRepository);

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const position = useSelector((state: StakingRootState) =>
        productId === null ? null : selectStakingPosition(state, accountKey, productId),
    );

    const descriptor = useSelector((state: StakingRootState) =>
        productId === null ? null : selectStakingProductDescriptor(state, productId),
    );

    if (
        account === null ||
        descriptor?.networkSymbol !== account.symbol ||
        !descriptor.operations.includes(operation)
    ) {
        return null;
    }

    const adapter = stakingProductRepository.get(descriptor.id);

    return adapter.getAmountBounds({ account, position, operation, options });
};
