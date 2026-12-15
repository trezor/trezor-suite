import { type PropsWithChildren } from 'react';
import { useSelector } from 'react-redux';

import { DiscoveryWarning } from '@suite/discovery';
import { selectRouteName } from '@suite/router';
import { type DeviceRootState } from '@suite-common/device';
import { selectIsAllTradingDisabled } from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Column, Row } from '@trezor/components';

import { TradingLayoutNavigation } from '#src/views/wallet/trading/common/TradingLayout/TradingLayoutNavigation';
import { useTradingPageHeader } from '#src/views/wallet/trading/common/TradingLayout/useTradingPageHeader';

type TradingLayoutProps = PropsWithChildren<{
    deviceKey: DeviceKey | undefined;
}>;

export const TradingLayout = ({ deviceKey, children }: TradingLayoutProps) => {
    const routeName = useSelector(selectRouteName);
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const isAllTradingDisabled = useSelector(selectIsAllTradingDisabled);

    useTradingPageHeader();

    return (
        <Column data-testid="@trading" gap={16}>
            {isDiscoveryRunning && <DiscoveryWarning />}
            {!isAllTradingDisabled && (
                <Row justifyContent="center">
                    <TradingLayoutNavigation route={routeName} />
                </Row>
            )}
            {children}
        </Column>
    );
};
