import { useSelector } from 'react-redux';

import { DiscoveryWarning } from '@suite/discovery';
import { TradingTokenMetadataProvider } from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Card, Column } from '@trezor/components';

import { BuyConfirmButton } from './components/BuyConfirmButton';
import { BuyConfirmCryptoAmount } from './components/BuyConfirmCryptoAmount';
import { BuyConfirmFiatAmount } from './components/BuyConfirmFiatAmount';
import { BuyConfirmHeader } from './components/BuyConfirmHeader';
import { BuyConfirmPaymentMethod } from './components/BuyConfirmPaymentMethod';
import { BuyConfirmProvider } from './components/BuyConfirmProvider';
import { BuyFooter } from './components/BuyFooter';
import { useBuyConfirm } from './hooks/useBuyConfirm';
import { KYCWarning } from '../../components/KYCWarning/KYCWarning';
import { SelectedOfferInfo } from '../../components/SelectedOfferInfo/SelectedOfferInfo';

export const BuyConfirmScreen = () => {
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { hasQuote, confirmTrade, isConfirmDisabled } = useBuyConfirm();

    if (!hasQuote) {
        return null;
    }

    return (
        <TradingTokenMetadataProvider>
            {isDiscoveryRunning && (
                <Column margin={{ bottom: 16 }}>
                    <DiscoveryWarning />
                </Column>
            )}
            <Column width="100%" alignItems="center">
                <Card maxWidth="440px" data-testid="@trading/selected-offer">
                    <Column gap={12}>
                        <BuyConfirmHeader />
                        <SelectedOfferInfo cryptoAmount={<BuyConfirmCryptoAmount />}>
                            <BuyConfirmFiatAmount />
                            <BuyConfirmPaymentMethod />
                            <BuyConfirmProvider />
                        </SelectedOfferInfo>
                        <Column gap={12}>
                            <BuyConfirmButton
                                onConfirm={confirmTrade}
                                isDisabled={isConfirmDisabled}
                            />
                            <KYCWarning />
                        </Column>
                    </Column>
                </Card>
            </Column>
            <BuyFooter />
        </TradingTokenMetadataProvider>
    );
};
