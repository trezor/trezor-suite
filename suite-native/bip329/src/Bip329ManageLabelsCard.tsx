import { type DeviceKey } from '@suite-common/suite-types';
import { Box, CardWithIconLayout, HStack, Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type StaticSessionId } from '@trezor/device-utils';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { Bip329ExportButton } from './Bip329ExportButton';
import { Bip329ImportButton } from './Bip329ImportButton';

type Bip329ManageLabelsCardProps = {
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
    deviceStaticSessionId: StaticSessionId;
    deviceKey: DeviceKey | undefined;
};

export const Bip329ManageLabelsCard = ({
    accountDescriptor,
    networkSymbol,
    deviceStaticSessionId,
    deviceKey,
}: Bip329ManageLabelsCardProps) => (
    <CardWithIconLayout
        icon="fileArrowDown"
        title={<Translation id="moduleAccounts.accountSettingsBip329.title" />}
    >
        <VStack marginTop="sp2" spacing="sp16">
            <Text variant="body-sm" color="contentSecondary" adjustsFontSizeToFit numberOfLines={3}>
                <Translation id="moduleAccounts.accountSettingsBip329.description" />
            </Text>
            <HStack spacing="sp12">
                <Box flex={1}>
                    <Bip329ImportButton
                        accountDescriptor={accountDescriptor}
                        deviceStaticSessionId={deviceStaticSessionId}
                    />
                </Box>
                <Box flex={1}>
                    <Bip329ExportButton
                        accountDescriptor={accountDescriptor}
                        networkSymbol={networkSymbol}
                        deviceStaticSessionId={deviceStaticSessionId}
                        deviceKey={deviceKey}
                    />
                </Box>
            </HStack>
        </VStack>
    </CardWithIconLayout>
);
