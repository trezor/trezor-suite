import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { selectTradingSellIsLoading, sellThunks } from '@suite-common/trading';
import { useFormState, useWatch } from '@suite-native/forms';
import {
    type AppTabsParamList,
    type AppTabsRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type TabToStackCompositeNavigationProp,
    TradingStackRoutes,
} from '@suite-native/navigation';
import { useSellAnalyticReportCallback } from '@suite-native/trading-analytics';
import { selectSellSelectedSendAccount } from '@suite-native/trading-state';
import { type SellFormType } from '@suite-native/trading-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProps = TabToStackCompositeNavigationProp<
    AppTabsParamList,
    AppTabsRoutes.Trading,
    RootStackParamList
>;

type SellSelectQuoteReturn = {
    canProceed: boolean;
    selectQuote: () => Promise<void>;
};

export const useSellSelectQuote = (form: SellFormType): SellSelectQuoteReturn => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProps>();
    const { control } = form;
    const { isValid } = useFormState({ control });
    const candidateQuote = useWatch({ control, name: 'quote' });
    const isLoading = useSelector(selectTradingSellIsLoading);

    const sendAccount = useSelector(selectSellSelectedSendAccount);

    const canProceed = isValid && !!candidateQuote && !!sendAccount && !isLoading;
    const analyticsReportCallback = useSellAnalyticReportCallback(candidateQuote);

    const selectQuote = useCallback(async () => {
        if (!candidateQuote || isLoading) {
            return;
        }

        analyticsReportCallback('sell-form', 'continue');

        const nextStep = () => {
            // txn handling will be done in the next step
            navigation.navigate(RootStackRoutes.TradingStack, {
                screen: TradingStackRoutes.TradingSellPreview,
            });
        };

        await dispatch(
            sellThunks.selectQuoteThunk({
                quote: candidateQuote,
                nextStep,
            }),
        );
    }, [candidateQuote, isLoading, analyticsReportCallback, dispatch, navigation]);

    return {
        canProceed,
        selectQuote,
    };
};
