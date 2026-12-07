import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type BlockchainRootState,
    selectIsCustomBackendConfigured,
} from '@suite-common/wallet-core';
import { Box, IconButton } from '@suite-native/atoms';
import {
    type RootStackParamList,
    RootStackRoutes,
    SettingsStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type NetworkBackendsButtonProps = {
    symbol: NetworkSymbol;
};

type NavigationProps = StackNavigationProps<RootStackParamList, RootStackRoutes>;

const configIndicatorStyle = prepareNativeStyle(({ borders, colors }) => ({
    position: 'absolute',
    top: -6,
    right: -6,
    width: 14,
    height: 14,
    borderRadius: borders.radii.round,
    borderWidth: borders.widths.large,
    borderColor: colors.elementFillElevated,
    backgroundColor: colors.elementFillNeutralBold,
}));

export const NetworkBackendsButton = ({ symbol }: NetworkBackendsButtonProps) => {
    const navigation = useNavigation<NavigationProps>();
    const { applyStyle } = useNativeStyles();

    const isCustomBackendConfigured = useSelector((state: BlockchainRootState) =>
        selectIsCustomBackendConfigured(state, symbol),
    );

    const navigateToNetworkBackends = () =>
        navigation.navigate(RootStackRoutes.SettingsScreenStack, {
            screen: SettingsStackRoutes.SettingsNetworkBackends,
            params: { networkSymbol: symbol },
        });

    return (
        <Box>
            <IconButton
                iconName="sliders"
                size="small"
                intent="neutral"
                priority="secondary"
                hitSlop={8}
                onPress={navigateToNetworkBackends}
            />
            {isCustomBackendConfigured && <Box style={applyStyle(configIndicatorStyle)} />}
        </Box>
    );
};
