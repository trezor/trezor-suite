import { Translation } from '@suite/intl';
import {
    PORTFOLIO_TRACKER_DEVICE_STATE,
    selectDeviceThunk,
    selectIsPortfolioTrackerDevice,
} from '@suite-common/device';
import {
    selectAccountsByDeviceState,
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectWatchOnlyWallet,
} from '@suite-common/wallet-core';
import { Card, Column, Icon, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { EyeIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { redirectAfterWalletSelectedThunk } from '#src/actions/wallet/addWalletThunk';
import { FiatHeader } from '#src/components/wallet/FiatHeader';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useTotalFiatBalance } from '#src/hooks/wallet/useTotalFiatBalance';
import { type ForegroundAppProps } from '#src/types/suite';

type WatchOnlyWalletItemProps = {
    onCancel?: ForegroundAppProps['onCancel'];
};

export const WatchOnlyWalletItem = ({ onCancel }: WatchOnlyWalletItemProps) => {
    const { dispatch } = useServices(injectDispatch);
    const watchOnlyWallet = useSelector(selectWatchOnlyWallet);
    const isSelected = useSelector(selectIsPortfolioTrackerDevice);
    const accounts = useSelector(state =>
        selectAccountsByDeviceState(state, PORTFOLIO_TRACKER_DEVICE_STATE),
    );
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const currentFiatRates = useSelector(selectCurrentFiatRates);
    const walletBalance = useTotalFiatBalance(accounts, baseCurrencyCode, currentFiatRates);

    if (!watchOnlyWallet) return null;

    const handleClick = () => {
        dispatch(selectDeviceThunk({ device: watchOnlyWallet }));
        dispatch(redirectAfterWalletSelectedThunk({ forceDeviceDashboard: true }));
        onCancel?.(false);
    };

    return (
        <Card
            onClick={handleClick}
            tabIndex={0}
            isSelected={isSelected}
            data-testid="@switch-device/watch-only-wallet"
        >
            <Row gap={12} justifyContent="space-between">
                <Row gap={12}>
                    <Icon as={EyeIcon} size={24} intent="neutral" priority="secondary" />
                    <Column alignItems="flex-start">
                        <Text typographyStyle={isSelected ? 'body-md-strong' : 'body-md'}>
                            <Translation id="TR_WATCH_ONLY_WALLET" />
                        </Text>
                        <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                            <Translation id="TR_WATCH_ONLY_WALLET_STATUS" />
                        </Text>
                    </Column>
                </Row>
                <FiatHeader
                    amount={walletBalance}
                    size="medium"
                    localCurrency={baseCurrencyCode}
                    data-testid="@switch-device/watch-only-wallet/fiat-amount"
                />
            </Row>
        </Card>
    );
};
