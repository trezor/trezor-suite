import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { selectIsFeeRefetchBlockedByModal } from '@suite/fees';
import {
    openSellFormThunk,
    selectSellFormAccount,
    selectSellFormIsMax,
    sellFormActions,
} from '@suite-common/trading';
import { useFetchFees } from '@suite-common/wallet-core';
import { Banner, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { SellContinueButton } from './components/SellContinueButton';
import { SellCountryField } from './components/SellCountryField';
import { SellCountrySubdivisionField } from './components/SellCountrySubdivisionField';
import { SellFeeEstimateError } from './components/SellFeeEstimateError';
import { SellOfferMessage } from './components/SellOfferMessage';
import { SellOtcBanner } from './components/SellOtcBanner';
import { SellPaymentMethodField } from './components/SellPaymentMethodField';
import { SellProviderField } from './components/SellProviderField';
import { SellTorWarning } from './components/SellTorWarning';
import { SellYouGet } from './components/SellYouGet';
import { SellYouPay } from './components/SellYouPay';
import { FormCard } from '../../components/FormCard/FormCard';
import { FormLayout } from '../../components/FormLayout/FormLayout';

export const TradingSellForm = () => {
    const { dispatch } = useServices(injectDispatch);
    const account = useSelector(selectSellFormAccount);
    const isFeeRefetchBlockedByModal = useSelector(selectIsFeeRefetchBlockedByModal);
    const isMax = useSelector(selectSellFormIsMax);

    useFetchFees({
        networkSymbol: account?.symbol,
        isRefetchDisabled: isFeeRefetchBlockedByModal || isMax,
    });

    useEffect(() => {
        dispatch(openSellFormThunk());

        return () => {
            dispatch(sellFormActions.closed());
        };
    }, [dispatch]);

    return (
        <FormLayout data-testid="@trading/form">
            {/* TEMPORARY(POC): Remove once the rebuilt form replaces the current one. */}
            <Banner
                intent="warning"
                icon
                description="Showing the sell form POC. Turn debug mode off for the current form."
            />
            <Column gap={20}>
                <FormCard>
                    <SellYouPay />
                    <SellYouGet />
                </FormCard>
                <FormCard>
                    <SellCountryField />
                    <SellCountrySubdivisionField />
                    <SellPaymentMethodField />
                    <SellProviderField />
                </FormCard>
            </Column>
            <SellOfferMessage />
            <SellTorWarning />
            <SellContinueButton />
            <SellFeeEstimateError />
            <SellOtcBanner />
        </FormLayout>
    );
};
