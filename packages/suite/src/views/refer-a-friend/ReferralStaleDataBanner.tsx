import { useSelector } from 'react-redux';

import { injectDesktopAnalytics } from '@suite/analytics';
import { toggleConnectionModal } from '@suite/device';
import { Translation } from '@suite/intl';
import { events } from '@suite-common/analytics';
import { selectIsDeviceConnected, selectSelectedDeviceLabelOrName } from '@suite-common/device';
import {
    fetchReferralAccountThunk,
    fetchReferralProgramThunk,
    selectReferralProgramRequest,
    selectReferralStaleDataReason,
    selectReferralWalletRequestState,
} from '@suite-common/refer-a-friend';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useReferralActions } from './useReferralActions';

type ReferralStaleDataBannerProps = {
    deviceId: string;
};

/**
 * Shown above the last saved data of a joined wallet, when they could not be updated.
 */
export const ReferralStaleDataBanner = ({ deviceId }: ReferralStaleDataBannerProps) => {
    const staleDataReason = useSelector(selectReferralStaleDataReason);
    const programRequest = useSelector(selectReferralProgramRequest);
    const requestState = useSelector(selectReferralWalletRequestState);
    const isDeviceConnected = useSelector(selectIsDeviceConnected);
    const deviceName = useSelector(selectSelectedDeviceLabelOrName);

    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { deriveKey } = useReferralActions();

    if (staleDataReason === null) {
        return null;
    }

    const loadRewards = () => {
        analytics.report({
            type: events.promoReferAFriendEvent.name,
            payload: { action: 'load-rewards' },
        });
        deriveKey();
    };

    if (staleDataReason === 'apiError') {
        const retry = () => {
            dispatch(fetchReferralProgramThunk());
            dispatch(fetchReferralAccountThunk({ deviceId }));
        };

        return (
            <Banner
                intent="warning"
                icon
                isIconVerticallyCentered
                data-testid="@referral/stale-data/api-error"
                description={<Translation id="TR_REFERRAL_STALE_DATA" />}
                rightContent={
                    <Banner.Button
                        onClick={retry}
                        isLoading={
                            programRequest.status === 'loading' || requestState.status === 'loading'
                        }
                        data-testid="@referral/stale-data/retry"
                    >
                        <Translation id="TR_TRY_AGAIN" />
                    </Banner.Button>
                }
            />
        );
    }

    // The key is missing, it has to be derived on the device again.
    return (
        <Banner
            intent="warning"
            icon
            isIconVerticallyCentered
            data-testid="@referral/stale-data/key-missing"
            description={
                <Translation
                    id={
                        isDeviceConnected
                            ? 'TR_REFERRAL_STALE_DATA_CONFIRM_ON_DEVICE'
                            : 'TR_REFERRAL_STALE_DATA_CONNECT_DEVICE'
                    }
                    values={{ deviceName }}
                />
            }
            rightContent={
                isDeviceConnected ? (
                    <Banner.Button
                        onClick={loadRewards}
                        isLoading={requestState.pendingAction === 'deriveKey'}
                        data-testid="@referral/stale-data/load"
                    >
                        <Translation id="TR_REFERRAL_LOAD_REWARDS" />
                    </Banner.Button>
                ) : (
                    <Banner.Button
                        onClick={() => dispatch(toggleConnectionModal())}
                        data-testid="@referral/stale-data/connect"
                    >
                        <Translation id="TR_CONNECT" />
                    </Banner.Button>
                )
            }
        />
    );
};
