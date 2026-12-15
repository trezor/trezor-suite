import { type DeviceKey } from '@suite-common/suite-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { AddressLabel } from '@suite-native/address';
import { HStack, Text } from '@suite-native/atoms';
import { AddressFormatter, ExactCryptoAmountFormatter } from '@suite-native/formatters';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { type AccountAddress, type StaticSessionId } from '@trezor/connect';
import { getAddressPathIndex } from '@trezor/crypto-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';

type ReceiveAddressListItemProps = {
    address: AccountAddress;
    symbol: NetworkSymbol;
    deviceStaticSessionId: StaticSessionId;
    deviceKey: DeviceKey | undefined;
};

export const ReceiveAddressListItem = ({
    address,
    symbol,
    deviceStaticSessionId,
    deviceKey,
}: ReceiveAddressListItemProps) => {
    const addressIndex = getAddressPathIndex(address.path);
    const isUsed = !!address.transfers;

    return (
        <HStack justifyContent="space-between" alignItems="center" spacing="sp12">
            <HStack spacing="sp8" alignItems="center" flex={1}>
                {addressIndex !== undefined && (
                    <Text variant="body-md" color="contentSecondary">
                        {addressIndex}
                    </Text>
                )}
                <AddressLabel
                    address={address.address}
                    deviceStaticSessionId={deviceStaticSessionId}
                    deviceKey={deviceKey}
                    variant="body-md"
                    color="contentPrimary"
                    fallback={
                        <AddressFormatter
                            value={address.address}
                            format="short"
                            variant="body-md"
                            color="contentPrimary"
                        />
                    }
                />
            </HStack>
            <HStack spacing="sp12" alignItems="center">
                {isUsed ? (
                    <ExactCryptoAmountFormatter
                        value={formatNetworkAmount(address.received ?? '0', symbol)}
                        symbol={symbol}
                        variant="body-md"
                        color="contentPrimary"
                    />
                ) : (
                    <Text variant="body-md" color="contentSecondary">
                        <Translation id="moduleReceive.addressList.unused" />
                    </Text>
                )}
                <Icon name="caretRight" size="mediumLarge" color="contentSecondary" />
            </HStack>
        </HStack>
    );
};
