import { useSelector } from 'react-redux';

import { useRoute } from '@react-navigation/native';

import { type DeviceRootState, selectIsDeviceConnected } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Box, PictogramTitleHeader, type PictogramTitleHeaderProps } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { ReceiveStackRoutes } from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const PLACEHOLDER_HEIGHT = 380;

type AccountsListEmptyPlaceholderProps = {
    deviceKey: DeviceKey | undefined;
    isFilterEmpty?: boolean;
};

const titleVariant = prepareNativeStyle(_ => ({
    justifyContent: 'center',
    alignItems: 'center',
    height: PLACEHOLDER_HEIGHT,
}));

export const AccountsListEmptyPlaceholder = ({
    deviceKey,
    isFilterEmpty,
}: AccountsListEmptyPlaceholderProps) => {
    const { applyStyle } = useNativeStyles();
    const route = useRoute();

    const isReceiveRoute =
        route.name === ReceiveStackRoutes.ReceiveAccounts ||
        route.name === ReceiveStackRoutes.ReceiveAddress;

    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, deviceKey),
    );

    const pictogramTitleHeaderProps: Omit<PictogramTitleHeaderProps, 'variant'> = (() => {
        if (!isFilterEmpty) {
            return {
                icon: 'magnifyingGlass',
                title: <Translation id="search.noResults" />,
            };
        }
        if (isReceiveRoute) {
            return {
                icon: 'arrowLineDown',
                title: <Translation id="moduleAccounts.emptyState.noAccountsTitle" />,
                titleVariant: 'headline-md',
                subtitle: <Translation id="moduleAccounts.emptyState.noAccountsReceiveSubtitle" />,
            };
        }

        return {
            icon: 'coins',
            title: <Translation id="moduleAccounts.emptyState.noAccountsTitle" />,
            titleVariant: 'headline-md',
            subtitle: (
                <Translation
                    id={
                        isDeviceConnected
                            ? 'moduleAccounts.emptyState.addSubtitle'
                            : 'moduleAccounts.emptyState.noAccountsSubtitle'
                    }
                />
            ),
        };
    })();

    return (
        <Box style={applyStyle(titleVariant)}>
            <PictogramTitleHeader variant="info" {...pictogramTitleHeaderProps} />
        </Box>
    );
};
