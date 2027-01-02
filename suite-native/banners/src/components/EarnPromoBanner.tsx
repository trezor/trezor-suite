import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { BannerFull, Button, HStack, IconButton } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    AppTabsRoutes,
    EarnStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { selectIsRegionRestricted } from '@suite-native/regions';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { setIsEarnBannerClosed } from '../bannerFlagsSlice';

type NavigationProp = StackNavigationProps<RootStackParamList, RootStackRoutes.AppTabs>;

interface EarnPromoBannerProps {
    symbol: NetworkSymbol;
    title: ReactNode;
    description: ReactNode;
    onExplore?: () => void;
    onClose?: () => void;
}

export const EarnPromoBanner = ({
    symbol,
    title,
    description,
    onExplore,
    onClose,
}: EarnPromoBannerProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const navigation = useNavigation<NavigationProp>();
    const { dispatch } = useServices(injectDispatch);

    if (isRegionRestricted) return null;

    const onExploreClick = () => {
        navigation.popTo(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.EarnStack,
            params: { screen: EarnStackRoutes.Earn },
        });
    };

    const onCloseClick = () => {
        dispatch(setIsEarnBannerClosed(symbol));
    };

    return (
        <BannerFull iconName="piggyBank" title={title} description={description} intent="brand">
            <HStack marginTop="sp8">
                <Button intent="brand" size="small" onPress={onExplore ?? onExploreClick}>
                    <Translation id="earn.promoStakeBanner.exploreButton" />
                </Button>

                <IconButton
                    intent="brand"
                    priority="secondary"
                    size="small"
                    iconName="x"
                    onPress={onClose ?? onCloseClick}
                    testID="@earn/promo-banner/close"
                />
            </HStack>
        </BannerFull>
    );
};
