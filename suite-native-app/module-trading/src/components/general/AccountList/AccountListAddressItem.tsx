import { type DeviceKey } from '@suite-common/suite-types';
import { AddressLabel } from '@suite-native/address';
import { AddressFormatter } from '@suite-native/formatters';
import { type ReceiveAccount } from '@suite-native/trading-types';

import { AccountListBaseItem } from './AccountListBaseItem';

export type AccountListAddressItemProps = {
    receiveAccount: ReceiveAccount;
    deviceKey: DeviceKey | undefined;
    isFreshAddress: boolean;
    onPress: () => void;
};

export const AccountListAddressItem = ({
    receiveAccount,
    deviceKey,
    isFreshAddress,
    onPress,
}: AccountListAddressItemProps) => {
    const { address } = receiveAccount;

    if (!address) {
        return null;
    }

    return (
        <AccountListBaseItem
            receiveAccount={receiveAccount}
            deviceKey={deviceKey}
            label={
                <AddressLabel
                    address={address.address}
                    deviceStaticSessionId={receiveAccount.account.deviceState}
                    deviceKey={deviceKey}
                    fallback={<AddressFormatter value={address.address} format="long" />}
                    numberOfLines={1}
                />
            }
            isAddressDetail={true}
            isFreshAddress={isFreshAddress}
            onPress={onPress}
        />
    );
};
