import { type ReactNode } from 'react';

import { type DeviceKey } from '@suite-common/suite-types';
import { Box } from '@suite-native/atoms';
import { ConnectDeviceScreenHeader } from '@suite-native/device-authorization';
import { Screen } from '@suite-native/navigation';
import { type NativeStyleObject, prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type ConnectDeviceScreenViewProps = {
    deviceKey: DeviceKey | undefined;
    children: ReactNode;
    style?: NativeStyleObject;
    shouldDisplayCancelButton?: boolean;
};

const contentStyle = prepareNativeStyle(_ => ({
    flex: 1,
}));

export const ConnectDeviceScreenView = ({
    deviceKey,
    children,
    style,
    shouldDisplayCancelButton,
}: ConnectDeviceScreenViewProps) => {
    const { applyStyle } = useNativeStyles();

    return (
        <Screen
            header={
                <ConnectDeviceScreenHeader
                    deviceKey={deviceKey}
                    shouldDisplayCancelButton={shouldDisplayCancelButton}
                />
            }
            noHorizontalPadding
            noBottomPadding
            isScrollable={false}
            hasBottomInset={false}
        >
            <Box style={[applyStyle(contentStyle), style]}>{children}</Box>
        </Screen>
    );
};
