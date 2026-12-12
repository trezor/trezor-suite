import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useFormatters } from '@suite-common/formatters';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    WALLET_SDK_SOURCE_MOBILE,
    getStakingContractAddress,
    selectAccountByKey,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { useForm, useWatch } from '@suite-native/forms';
import { useTranslate } from '@suite-native/intl';
import { buildStakeData } from '@trezor/network-ethereum-suite-common';

import { type EarnFormValues, earnFormValidationSchema } from '../../utils/earn/earnFormSchema';
import { buildEarnComposeFormState } from '../../utils/earn/utils';
import { useComposeEarnFees } from '../earn/useComposeEarnFees';

export const useStakingForm = (accountKey: AccountKey, isSubmitted = false) => {
    const { translate } = useTranslate();
    const { CryptoAmountFormatter } = useFormatters();
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const network = account ? getNetwork(account.symbol) : null;

    const form = useForm<EarnFormValues>({
        validation: earnFormValidationSchema,
        mode: 'onTouched',
        context: {
            symbol: account?.symbol,
            availableBalance: account
                ? formatNetworkAmount(account.availableBalance, account.symbol)
                : undefined,
            decimals: network?.decimals,
            translate,
            formatCryptoAmount: account
                ? (amount: string) =>
                      CryptoAmountFormatter.format(amount, {
                          symbol: account.symbol,
                          isBalance: true,
                          withSymbol: false,
                      })
                : undefined,
        },
        defaultValues: { amount: '', fiat: '' },
    });

    const amountValue = useWatch({ control: form.control, name: 'amount' });
    const {
        formState: { isValid },
    } = form;

    const networkType = account?.networkType;
    const contractAddress = account ? getStakingContractAddress(account, 'stake') : undefined;
    const stakeFormState = useMemo(() => {
        if (contractAddress === undefined || !isValid || !amountValue) return undefined;

        if (networkType === 'solana') {
            return buildEarnComposeFormState(contractAddress, amountValue, '');
        }

        return buildEarnComposeFormState(
            contractAddress,
            amountValue,
            buildStakeData(WALLET_SDK_SOURCE_MOBILE),
        );
    }, [contractAddress, networkType, isValid, amountValue]);

    const fees = useComposeEarnFees({
        accountKey,
        formState: stakeFormState,
        formDraftPrefix: 'stake',
        isSubmitted,
    });

    if (!account) return null;

    return {
        form,
        amountValue,
        account,
        ...fees,
    };
};
