import { useState } from 'react';
import { useSelector } from 'react-redux';

import { type TokenAddress } from '@suite-common/tokens';
import {
    type AccountsRootState,
    type FeesRootState,
    type SendRootState,
    selectAccountNetworkSymbol,
    selectNetworkFeeStatus,
    selectRawNetworkFeeInfo,
    selectSendFormDraftByKey,
    updateFeeInfoThunk,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { BannerInline, Box } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { updateSelectedFeeLevelThunk } from '@suite-native/send';
import { FeeSelector } from '@suite-native/transaction-management';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type SendFeeSectionProps = {
    accountKey: AccountKey;
    tokenContract?: TokenAddress;
    isFormValid: boolean;
    isNewPayment: boolean;
};

export const SendFeeSection = ({
    accountKey,
    tokenContract,
    isFormValid,
    isNewPayment,
}: SendFeeSectionProps) => {
    const networkSymbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );
    const storedDraft = useSelector((state: SendRootState) =>
        selectSendFormDraftByKey(state, accountKey, tokenContract),
    );
    // A scan keeps the previous draft until the first valid estimate replaces it.
    // Opening the picker sooner must not restore the previous payment's fee or Send max.
    const [previousDraft] = useState(isNewPayment ? storedDraft : null);
    const formDraft = storedDraft === previousDraft ? null : storedDraft;
    const rawNetworkFeeInfo = useSelector((state: FeesRootState) =>
        selectRawNetworkFeeInfo(state, networkSymbol ?? undefined),
    );
    const networkFeeStatus = useSelector((state: FeesRootState) =>
        selectNetworkFeeStatus(state, networkSymbol ?? undefined),
    );

    const { dispatch } = useServices(injectDispatch);

    if (!isFormValid || !networkSymbol) {
        return null;
    }

    const areNetworkFeesUnavailable =
        networkFeeStatus === 'error' && !rawNetworkFeeInfo?.levels.length;

    const retryNetworkFeeFetch = () => {
        dispatch(updateFeeInfoThunk({ networkSymbol }));
    };

    return (
        <Box marginTop="sp16">
            {areNetworkFeesUnavailable ? (
                <BannerInline
                    intent="critical"
                    title={<Translation id="moduleSend.fees.unavailable" />}
                    buttonLabel={<Translation id="generic.buttons.retry" />}
                    onButtonPress={retryNetworkFeeFetch}
                />
            ) : (
                <FeeSelector
                    accountKey={accountKey}
                    tokenContract={tokenContract}
                    updateThunk={updateSelectedFeeLevelThunk}
                    selectedFee={formDraft?.selectedFee ?? 'normal'}
                    selectedFeePerUnit={formDraft?.feePerUnit}
                    selectedSetMaxOutputId={formDraft?.setMaxOutputId}
                    formDraft={formDraft}
                />
            )}
        </Box>
    );
};
