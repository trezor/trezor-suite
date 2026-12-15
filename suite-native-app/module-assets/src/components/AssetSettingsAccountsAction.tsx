import { useSelector } from 'react-redux';

import { type AssetDetailState, selectWalletAssetAccountKeysCount } from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { HStack, Text } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetSettingsAction } from './AssetSettingsAction';

type AssetSettingsAccountsActionProps = {
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
    onOpenAccounts: () => void;
};

export const AssetSettingsAccountsAction = ({
    networkSymbol,
    tokenContract,
    onOpenAccounts,
}: AssetSettingsAccountsActionProps) => {
    const accountsCount = useSelector((state: AssetDetailState) =>
        selectWalletAssetAccountKeysCount(
            state,
            networkSymbol,
            tokenContract,
            selectSelectedDeviceKey(state),
        ),
    );
    const { analytics } = useServices(injectNativeAnalytics);

    const openAccounts = () => {
        analytics.report({
            type: events.navigateFlowEvent.name,
            payload: { action: 'navigate', type: 'account-list', from: 'menu', networkSymbol },
        });
        onOpenAccounts();
    };

    return (
        <AssetSettingsAction
            iconName="wallet"
            label={<Translation id="moduleAssets.assetDetailScreen.settings.accounts" />}
            onPress={openAccounts}
            testID="@asset-detail/settings/accounts-button"
            rightContent={
                <HStack alignItems="center" spacing="sp16">
                    <Text variant="body-sm">{accountsCount}</Text>
                    <Icon name="caretRight" color="contentSecondary" size="mediumLarge" />
                </HStack>
            }
        />
    );
};
