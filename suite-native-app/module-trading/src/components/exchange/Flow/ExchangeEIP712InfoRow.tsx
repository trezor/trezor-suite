import { BulletList, BulletListItem } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { TradeInfoRow } from '@suite-native/trading-atoms';

export const ExchangeEIP712InfoRow = () => (
    <TradeInfoRow testID="@exchange-flow/swap/eip712-info" verticalPadding="sp18">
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
    </TradeInfoRow>
);
