import { openModal } from '@suite/modal';
import {
    type StakingPositionNotice,
    getStakingPositionNotice,
    selectStakeableStakingProductDescriptorBySymbol,
} from '@suite-common/earn-staking';
import {
    type StakingProductDescriptor,
    hasPendingStakingOperation,
    isStakingPositionActive,
} from '@suite-common/earn-staking-common';
import { Feature, selectIsFeatureEnabled } from '@suite-common/message-system';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useSelector } from '#src/hooks/suite/useSelector';

import { getStakingEarnProvider } from '../getStakingEarnProvider';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

/**
 * Why a Cardano delegation should move to the provider Suite offers: a retired provider pays
 * nothing, a registered key without a pool delegates nowhere, and any other pool is not one Suite
 * offers.
 */
export type CardanoProviderUpdateKind = 'outdated-provider' | 'no-stake-pool' | 'external-provider';

export type CardanoProviderUpdate = {
    /** Null when the page offers no update of the provider. */
    kind: CardanoProviderUpdateKind | null;
    /** The product the update stakes on: the one the network stakes on. */
    offeredDescriptor: StakingProductDescriptor | null;
    isChangeDisabled: boolean;
    changeTooltipContent: string | null;
    onChangeProviderClick: () => void;
};

type GetProviderUpdateKindParams = {
    notice: StakingPositionNotice | null;
    isProviderPromotionEnabled: boolean;
};

// The remote switch silences only the promotion of the provider, never the key that delegates
// nowhere.
const getProviderUpdateKind = ({
    notice,
    isProviderPromotionEnabled,
}: GetProviderUpdateKindParams): CardanoProviderUpdateKind | null => {
    switch (notice?.kind) {
        case 'no-stake-pool':
            return notice.kind;
        case 'outdated-provider':
        case 'external-provider':
            return isProviderPromotionEnabled ? notice.kind : null;
        default:
            return null;
    }
};

// The update of the provider is a redelegation, which a key holding rewards alone cannot pay for,
// so it is offered only with a spendable balance, and not while a transaction is pending.
export const useCardanoProviderUpdate = (): CardanoProviderUpdate => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { dispatch } = useServices(injectDispatch);

    const offeredDescriptor = useSelector(state =>
        selectStakeableStakingProductDescriptorBySymbol(state, account.symbol),
    );
    const { isDisabled: isStakingSwitchedOff, message: changeTooltipContent } =
        useStakingOperationSwitch(offeredDescriptor?.id ?? null, 'stake');

    const isProviderPromotionEnabled = useSelector(state =>
        selectIsFeatureEnabled(state, Feature.banners.staking.ada.newProvider, true),
    );

    // The update stakes on the offered product, whose provider the modal names.
    const earnProvider =
        offeredDescriptor === null ? null : getStakingEarnProvider(offeredDescriptor.providerId);
    const isChangeDisabled = isStakingSwitchedOff || earnProvider === null;

    const kind =
        descriptor.networkType === 'cardano' &&
        position !== null &&
        isPositiveBalance(account.availableBalance) &&
        isStakingPositionActive(position) &&
        !hasPendingStakingOperation(position)
            ? getProviderUpdateKind({
                  notice: getStakingPositionNotice({
                      accountKey: account.key,
                      descriptor,
                      position,
                  }),
                  isProviderPromotionEnabled,
              })
            : null;

    const onChangeProviderClick = () => {
        if (isChangeDisabled || earnProvider === null) return;

        dispatch(
            openModal({
                type: 'earn-in-a-nutshell',
                flow: EarnFlow.UpdateProvider,
                provider: earnProvider,
                account,
                analyticsStep: 'staking-dashboard',
            }),
        );
    };

    return {
        kind,
        offeredDescriptor,
        isChangeDisabled,
        changeTooltipContent,
        onChangeProviderClick,
    };
};
