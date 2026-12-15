import { DiscoveryWarning } from '@suite/discovery';
import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { CardList, Column, Modal, Row } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { TradingReceiveAddressEmpty } from '#src/views/wallet/trading/common/TradingSelectedOffer/TradingReceiveAddress/TradingReceiveAddress';
import { useReceiveAddressModalControls } from '#src/views/wallet/trading/common/TradingSelectedOffer/TradingReceiveAddress/useReceiveAddressModalControls';

import { TradingReceiveAccountActivateNetworkButton } from './TradingReceiveAccountActivateNetworkButton';
import { TradingReceiveAccountAddSuiteButton } from './TradingReceiveAccountAddSuiteButton';
import { TradingReceiveAccountNonSuiteButton } from './TradingReceiveAccountNonSuiteButton';
import { TradingReceiveAccountSuiteOption } from './TradingReceiveAccountSuiteOption';
import { useTradingReceiveAddressValues } from '../useTradingReceiveAddressValues';

export const TradingReceiveAccountModal = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { tradingReceiveAddress } = useTradingReceiveAddressValues();
    const modalControls = useReceiveAddressModalControls();

    const isDiscoveryRunning = useSelector(state =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );
    const { suiteReceiveAccounts, canAddSuiteAccount, canUseNonSuiteAccount } =
        tradingReceiveAddress;

    const hasSuiteAccounts = !!(suiteReceiveAccounts && suiteReceiveAccounts.length > 0);
    const onCancel = () => {
        modalControls.close();
    };

    return (
        <Modal
            data-testid="@trading/receive-account-modal"
            heading={<Translation id="TR_TRADING_RECEIVE_SELECT_ACCOUNT" />}
            onCancel={onCancel}
            width={480}
        >
            <Column gap={12}>
                {isDiscoveryRunning && <DiscoveryWarning />}

                {!hasSuiteAccounts && !isDiscoveryRunning && (
                    <TradingReceiveAddressEmpty
                        title={<Translation id="TR_TRADING_RECEIVE_NO_ACCOUNT_TITLE" />}
                        text={<Translation id="TR_TRADING_RECEIVE_NO_ACCOUNT_TEXT" />}
                    />
                )}

                {hasSuiteAccounts && (
                    <CardList>
                        {suiteReceiveAccounts?.map(account => (
                            <TradingReceiveAccountSuiteOption
                                key={account.key}
                                deviceKey={selectedDeviceKey}
                                account={account}
                            />
                        ))}
                    </CardList>
                )}

                {(canAddSuiteAccount || canUseNonSuiteAccount) && (
                    <Row gap={8}>
                        {canAddSuiteAccount &&
                            (hasSuiteAccounts ? (
                                <TradingReceiveAccountAddSuiteButton
                                    deviceKey={selectedDeviceKey}
                                />
                            ) : (
                                <TradingReceiveAccountActivateNetworkButton
                                    deviceKey={selectedDeviceKey}
                                />
                            ))}
                        {canUseNonSuiteAccount && (
                            <TradingReceiveAccountNonSuiteButton deviceKey={selectedDeviceKey} />
                        )}
                    </Row>
                )}
            </Column>
        </Modal>
    );
};
