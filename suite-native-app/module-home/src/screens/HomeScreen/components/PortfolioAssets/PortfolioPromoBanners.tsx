import { useSelector } from 'react-redux';

import { Divider, VStack } from '@suite-native/atoms';
import { PromoBanners, selectHasVisiblePromoBanners } from '@suite-native/banners';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const fullWidthStyle = prepareNativeStyle(utils => ({
    marginHorizontal: -utils.spacings.sp16,
}));

export const PortfolioPromoBanners = () => {
    const hasVisiblePromoBanners = useSelector(selectHasVisiblePromoBanners);
    const { applyStyle } = useNativeStyles();

    if (!hasVisiblePromoBanners) return null;

    return (
        <VStack spacing="sp20" paddingTop="sp24" style={applyStyle(fullWidthStyle)}>
            <PromoBanners />
            <Divider />
        </VStack>
    );
};
