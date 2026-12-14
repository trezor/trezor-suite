import { useSelector } from 'react-redux';

import { injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { events } from '@suite-common/analytics';
import {
    type DeviceRootState,
    selectIsDeviceConnected,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Button, Card, Column, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

type ReferralRewardsKeyMissingProps = {
    isDerivingKey: boolean;
    onDeriveKey: () => void;
};

/**
 * UI To show when the link is stored, but the key is not (web, Linux without a keyring), so it needs a Trezor device to show the rewards.
 */
export const ReferralRewardsKeyMissing = ({
    isDerivingKey,
    onDeriveKey,
}: ReferralRewardsKeyMissingProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, selectedDeviceKey),
    );
    const { analytics } = useServices(injectDesktopAnalytics);

    const loadRewards = () => {
        analytics.report({
            type: events.promoReferAFriendEvent.name,
            payload: { action: 'load-rewards' },
        });
        onDeriveKey();
    };

    return (
        <Card data-testid="@referral/rewards-key-missing">
            <Column padding={{ vertical: 24, horizontal: 16 }} gap={16} alignItems="center">
                <Paragraph intent="neutral" priority="secondary" align="center">
                    <Translation
                        id={
                            isDeviceConnected
                                ? 'TR_REFERRAL_LOAD_REWARDS_DESCRIPTION'
                                : 'TR_REFERRAL_CONNECT_DESCRIPTION'
                        }
                    />
                </Paragraph>
                {isDeviceConnected && (
                    <Button
                        isLoading={isDerivingKey}
                        onClick={loadRewards}
                        data-testid="@referral/rewards-key-missing/load"
                    >
                        <Translation id="TR_REFERRAL_LOAD_REWARDS" />
                    </Button>
                )}
            </Column>
        </Card>
    );
};
