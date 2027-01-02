import { Translation } from '@suite-native/intl';
import { AppTabsRoutes, EarnStackRoutes } from '@suite-native/navigation';

import { setIsEthVaultPromoBannerClosed } from '../bannerFlagsSlice';
import { ETH_VAULT_PROMO_BANNER_IMAGE } from '../imageSources';
import { AppTabPromoBanner } from './AppTabPromoBanner';

export const EthVaultPromoBanner = () => (
    <AppTabPromoBanner
        bannerType="eth-vault"
        title={<Translation id="banner.ethVaultPromoBanner.title" />}
        ctaText={<Translation id="banner.ethVaultPromoBanner.button" />}
        imageSource={ETH_VAULT_PROMO_BANNER_IMAGE}
        target={[AppTabsRoutes.EarnStack, { screen: EarnStackRoutes.Earn }]}
        closeAction={setIsEthVaultPromoBannerClosed()}
        testID="@home/eth-vault-promo-cta"
    />
);
