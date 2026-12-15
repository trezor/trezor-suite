import { injectDesktopAnalytics } from '@suite/analytics';
import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    selectIsStakingAccountActive,
    useRefreshStakingProductInfo,
} from '@suite-common/earn-staking';
import { type StakeModalFlow } from '@suite-common/suite-types/src/staking';
import { type Account } from '@suite-common/wallet-types';
import { Grid, Modal } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { earnFlowToEventTypeMap } from '#src/constants/suite/staking';
import { StakeFormContext, useStakeForm } from '#src/hooks/earn/useStakeForm';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StakeButton } from './StakeForm/StakeButton';
import { StakeForm } from './StakeForm/StakeForm';
import { StakeInfoCards } from './StakeInfoCards/StakeInfoCards';

type StakeModalProps = {
    onCancel?: () => void;
    account: Account;
    flow: StakeModalFlow;
};

export const StakeModal = ({ onCancel, account, flow }: StakeModalProps) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const stakeContextValues = useStakeForm({ account });
    const { isBelowTablet } = useLayoutSize();

    /**
     * Refreshes product info older than five minutes.
     * The Cardano compose and sign read the pools from whatever is cached,
     * which is older while this refresh runs or after it fails.
     */
    useRefreshStakingProductInfo();

    const isStakingActive = useSelector(state => selectIsStakingAccountActive(state, account.key));
    const isUpdateProviderFlow = isStakingActive && account.networkType === 'cardano';

    const onCancelClick = () => {
        onCancel?.();

        analytics.report({
            type: earnFlowToEventTypeMap[flow],
            payload: {
                action: 'cancel',
                step: 'stake-form-modal',
                networkSymbol: account.symbol,
            },
        });
    };

    if (!stakeContextValues.stakingLimits) {
        return null;
    }

    return (
        <StakeFormContext.Provider value={stakeContextValues}>
            <Modal
                width={960}
                heading={
                    <Translation
                        id={
                            isUpdateProviderFlow ? 'TR_EARN_UPDATE_PROVIDER' : 'TR_EARN_STAKE_TOKEN'
                        }
                        values={{ symbol: <AssetSymbol networkSymbol={account.symbol} /> }}
                    />
                }
                onCancel={onCancelClick}
                bottomContent={<StakeButton flow={flow} deviceKey={selectedDeviceKey} />}
            >
                <Grid columns={isBelowTablet ? 1 : 2} gap={32} forceEqualColumns>
                    <StakeForm flow={flow} />
                    <StakeInfoCards account={account} flow={flow} />
                </Grid>
            </Modal>
        </StakeFormContext.Provider>
    );
};
