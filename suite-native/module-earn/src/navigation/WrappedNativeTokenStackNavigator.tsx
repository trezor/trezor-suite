import { useSelector } from 'react-redux';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type WrappedNativeTokenStackParamList,
    WrappedNativeTokenStackRoutes,
    stackNavigationOptionsConfig,
    useDisableIOSGesture,
} from '@suite-native/navigation';

import { EarnDeviceConnectionGuard } from '../components/earn/EarnDeviceConnectionGuard';
import { UnwrapNativeTokenCompleteScreen } from '../screens/earn/UnwrapNativeTokenCompleteScreen';
import { UnwrapNativeTokenReviewScreen } from '../screens/earn/UnwrapNativeTokenReviewScreen';
import { UnwrapNativeTokenScreen } from '../screens/earn/UnwrapNativeTokenScreen';
import { WrapNativeTokenCompleteScreen } from '../screens/earn/WrapNativeTokenCompleteScreen';
import { WrapNativeTokenReviewScreen } from '../screens/earn/WrapNativeTokenReviewScreen';
import { WrapNativeTokenScreen } from '../screens/earn/WrapNativeTokenScreen';

const WrappedNativeTokenStack = createNativeStackNavigator<WrappedNativeTokenStackParamList>();

export const WrappedNativeTokenStackNavigator = () => {
    useDisableIOSGesture();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <WrappedNativeTokenStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            <WrappedNativeTokenStack.Screen
                options={{ title: WrappedNativeTokenStackRoutes.WrapNativeToken }}
                name={WrappedNativeTokenStackRoutes.WrapNativeToken}
                component={WrapNativeTokenScreen}
            />
            <WrappedNativeTokenStack.Screen
                options={{ title: WrappedNativeTokenStackRoutes.WrapNativeTokenComplete }}
                name={WrappedNativeTokenStackRoutes.WrapNativeTokenComplete}
                component={WrapNativeTokenCompleteScreen}
            />
            <WrappedNativeTokenStack.Screen
                options={{ title: WrappedNativeTokenStackRoutes.UnwrapNativeToken }}
                name={WrappedNativeTokenStackRoutes.UnwrapNativeToken}
                component={UnwrapNativeTokenScreen}
            />
            <WrappedNativeTokenStack.Screen
                options={{ title: WrappedNativeTokenStackRoutes.UnwrapNativeTokenComplete }}
                name={WrappedNativeTokenStackRoutes.UnwrapNativeTokenComplete}
                component={UnwrapNativeTokenCompleteScreen}
            />
            <WrappedNativeTokenStack.Group
                screenLayout={({ children }) => (
                    <EarnDeviceConnectionGuard deviceKey={selectedDeviceKey}>
                        {children}
                    </EarnDeviceConnectionGuard>
                )}
            >
                <WrappedNativeTokenStack.Screen
                    options={{ title: WrappedNativeTokenStackRoutes.WrapNativeTokenReview }}
                    name={WrappedNativeTokenStackRoutes.WrapNativeTokenReview}
                    component={WrapNativeTokenReviewScreen}
                />
                <WrappedNativeTokenStack.Screen
                    options={{ title: WrappedNativeTokenStackRoutes.UnwrapNativeTokenReview }}
                    name={WrappedNativeTokenStackRoutes.UnwrapNativeTokenReview}
                    component={UnwrapNativeTokenReviewScreen}
                />
            </WrappedNativeTokenStack.Group>
        </WrappedNativeTokenStack.Navigator>
    );
};
