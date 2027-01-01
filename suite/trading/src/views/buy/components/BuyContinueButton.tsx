import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { useBuyFormQuote } from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';
import { useAsyncClickHandler } from '@trezor/react-utils';

import { BuyActivateTokenButton } from './BuyActivateTokenButton';
import { useReceiveContext } from '../../../components/ReceiveContext/receiveContext';
import { useStartTradingFlow } from '../../../tradingFlow/useStartTradingFlow';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormReceiveAddress } from '../hooks/useBuyFormReceiveAddress';
import { useBuyFormTokenActivation } from '../hooks/useBuyFormTokenActivation';

export const BuyContinueButton = () => {
    const { quote, isLoading } = useBuyFormQuote();
    const { receiveAddress } = useBuyFormReceiveAddress();
    const hasReceiveAddress = !!receiveAddress;
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const receiveContext = useReceiveContext();
    const startTradingFlow = useStartTradingFlow();
    const { submit } = useBuyFormActions();
    const { handleClick: handleSubmit, disabled: isSubmitting } = useAsyncClickHandler();
    const tokenActivation = useBuyFormTokenActivation(!!quote && hasReceiveAddress);

    if (!quote) {
        return null;
    }

    if (tokenActivation) {
        return (
            <BuyActivateTokenButton
                account={tokenActivation.account}
                token={tokenActivation.token}
                onModalClose={tokenActivation.refetch}
            />
        );
    }

    const handleClick = async () => {
        if (!hasReceiveAddress) {
            receiveContext.open('accountModal');

            return;
        }

        startTradingFlow();
        await handleSubmit(() => submit(quote));
    };

    return (
        <Button
            onClick={handleClick}
            isDisabled={isDiscoveryRunning}
            isLoading={isLoading || isSubmitting}
            intent="brand"
            size="large"
            width="100%"
            data-testid="@trading/form/buy-button"
        >
            <Translation id="TR_CONTINUE" />
        </Button>
    );
};
