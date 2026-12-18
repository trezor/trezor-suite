import { Translation } from '@suite/intl';
import { Column, H2, Text } from '@trezor/components';

import { useSelectedBuyProvider } from '../hooks/useSelectedBuyProvider';

export const BuyConfirmHeader = () => {
    const { name: providerName } = useSelectedBuyProvider();

    return (
        <Column margin={{ bottom: 16 }}>
            <H2 typographyStyle="headline-sm">
                <Translation id="TR_TRADING_BUY_CONFIRM_TITLE" values={{ providerName }} />
            </H2>
            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                <Translation id="TR_TRADING_BUY_CONFIRM_DESCRIPTION" />
            </Text>
        </Column>
    );
};
