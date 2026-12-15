import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDevices,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { isSelectedDevice } from '@suite-common/suite-utils';
import { type Account as WalletAccount } from '@suite-common/wallet-types';
import { findAccountDevice } from '@suite-common/wallet-utils';
import { type BadgeProps, type FlexProps, Row, Text } from '@trezor/components';
import { type TypographyStyle } from '@trezor/theme';

import { AccountLabel } from './AccountLabel';
import { WalletLabeling } from './WalletLabeling';

type AccountLabelingProps = {
    account: WalletAccount | WalletAccount[];
    accountTypeBadgeSize?: BadgeProps['size'];
    showAccountTypeBadge?: boolean;
    accountLabelRowProps?: Omit<FlexProps, 'children'>;
    typographyStyle?: TypographyStyle;
};

export const AccountLabeling = ({
    account,
    accountTypeBadgeSize,
    showAccountTypeBadge,
    accountLabelRowProps,
    typographyStyle,
}: AccountLabelingProps) => {
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectSelectedDeviceKey(state)),
    );
    const devices = useSelector(selectDevices);

    const accounts = !Array.isArray(account) ? [account] : account;

    if (accounts.length < 1) return null;

    const firstAccount = accounts[0];

    if (!firstAccount) return null;

    const accountLabel = (
        <AccountLabel
            account={firstAccount}
            showAccountTypeBadge={showAccountTypeBadge}
            accountTypeBadgeSize={accountTypeBadgeSize}
            rowProps={accountLabelRowProps}
            typographyStyle={typographyStyle}
        />
    );

    if (device && !accounts.some(a => a.deviceState === device.state?.staticSessionId)) {
        // account is not associated with selected device, add wallet label
        const accountDevice = findAccountDevice(firstAccount, devices);
        if (accountDevice) {
            // One inline row, so it fits single-line containers such as the transaction target
            // label and still flows inside translated sentences in toasts.
            return (
                <Row as="span" display="inline-flex" gap={4} maxWidth="100%">
                    <Text typographyStyle={typographyStyle} ellipsisLineCount={1}>
                        <WalletLabeling
                            device={accountDevice}
                            shouldUseDeviceLabel={!isSelectedDevice(device, accountDevice)}
                        />
                    </Text>
                    {accountLabel}
                </Row>
            );
        }
    }

    return accountLabel;
};
