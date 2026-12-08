import { Box, BulletList, BulletListItem } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

export const ExchangeEIP712Info = () => (
    <Box testID="@exchange-flow/swap/eip712-info" paddingHorizontal="sp16" paddingBottom="sp18">
        <BulletList textVariant="body-sm" spacing="sp8">
            <BulletListItem>
                <Translation id="moduleTrading.tradingExchangePreviewScreen.eip712Info.bullet1" />
            </BulletListItem>
            <BulletListItem>
                <Translation id="moduleTrading.tradingExchangePreviewScreen.eip712Info.bullet2" />
            </BulletListItem>
            <BulletListItem>
                <Translation id="moduleTrading.tradingExchangePreviewScreen.eip712Info.bullet3" />
            </BulletListItem>
        </BulletList>
    </Box>
);
