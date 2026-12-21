import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectSelectedBuyProvider } from '@suite-common/trading';
import { Column, H2, Text } from '@trezor/components';

export const BuyConfirmHeader = () => {
    const provider = useSelector(selectSelectedBuyProvider);

    if (!provider) {
        return null;
    }

    return (
        <Column margin={{ bottom: 16 }}>
            <H2 typographyStyle="headline-sm">
                <Translation
                    id="TR_TRADING_BUY_CONFIRM_TITLE"
                    values={{ providerName: provider.companyName }}
                />
            </H2>
            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                <Translation id="TR_TRADING_BUY_CONFIRM_DESCRIPTION" />
            </Text>
        </Column>
    );
};
