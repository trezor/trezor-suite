import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import {
    formatStakingAmount,
    isStakingOperationAvailable,
    useApproximateInstantUnstakeAmount,
    useStakingAccountPosition,
} from '@suite-common/earn-staking';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    WALLET_SDK_SOURCE_MOBILE,
    getStakingContractAddress,
    selectAccountByKey,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { useForm, useWatch } from '@suite-native/forms';
import { useTranslate } from '@suite-native/intl';
import {
    UNSTAKE_INTERCHANGES,
    buildUnstakeData,
    fromEther,
} from '@trezor/network-ethereum-suite-common';

import { type EarnFormValues } from '../../utils/earn/earnFormSchema';
import { isNetworkFeeAboveAmount } from '../../utils/earn/isNetworkFeeAboveAmount';
import { buildEarnComposeFormState } from '../../utils/earn/utils';
import { unstakeFormValidationSchema } from '../../utils/staking/unstakeFormSchema';
import { useComposeEarnFees } from '../earn/useComposeEarnFees';

export const useUnstakeForm = (accountKey: AccountKey, isSubmitted = false) => {
    const { translate } = useTranslate();

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const { position, totals, access } = useStakingAccountPosition(accountKey);

    const network = account ? getNetwork(account.symbol) : null;

    // The whole stake can be unstaked; a withdrawal waits for its own flow.
    const unstakableBalance = account
        ? formatStakingAmount({ amount: totals.staked, networkSymbol: account.symbol })
        : '0';
    const canClaim = isStakingOperationAvailable({ position, access, operation: 'withdraw' });
    const claimableAmount = account
        ? formatStakingAmount({ amount: totals.withdrawable, networkSymbol: account.symbol })
        : '0';

    const form = useForm<EarnFormValues>({
        validation: unstakeFormValidationSchema,
        mode: 'onTouched',
        context: {
            account,
            symbol: account?.symbol,
            unstakableBalance,
            decimals: network?.decimals,
            translate,
        },
        defaultValues: { amount: '', fiat: '' },
    });

    const amountValue = useWatch({ control: form.control, name: 'amount' });
    const {
        formState: { isValid },
    } = form;

    const networkType = account?.networkType;
    const contractAddress = account ? getStakingContractAddress(account, 'unstake') : undefined;
    const unstakeFormState = useMemo(() => {
        if (contractAddress === undefined || !isValid || !amountValue) return undefined;

        if (networkType === 'solana') {
            // Solana compose uses output amount (not calldata); pass the real amount, not '0'.
            return buildEarnComposeFormState(contractAddress, amountValue, '');
        }

        const amountWei = fromEther(amountValue).toWei();
        if (!isPositiveBalance(amountWei)) return undefined;

        return buildEarnComposeFormState(
            contractAddress,
            '0',
            buildUnstakeData(amountWei, UNSTAKE_INTERCHANGES, WALLET_SDK_SOURCE_MOBILE),
        );
    }, [contractAddress, networkType, isValid, amountValue]);

    const fees = useComposeEarnFees({
        accountKey,
        formState: unstakeFormState,
        formDraftPrefix: 'unstake',
        isSubmitted,
    });

    const approximatedInstantEthAmount = useApproximateInstantUnstakeAmount({
        account,
        amount: amountValue,
        source: WALLET_SDK_SOURCE_MOBILE,
    });

    if (!account) return null;

    const showNetworkFeeWarning = isNetworkFeeAboveAmount({
        amount: amountValue,
        feeInBaseUnits: fees.feeInBaseUnits,
        networkSymbol: account.symbol,
    });

    return {
        form,
        account,
        amountValue,
        unstakableBalance,
        canClaim,
        claimableAmount,
        showNetworkFeeWarning,
        ...fees,
        approximatedInstantEthAmount,
    };
};
