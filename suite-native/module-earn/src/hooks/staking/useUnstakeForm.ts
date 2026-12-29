import { useSelector } from 'react-redux';

import {
    formatStakingAmount,
    isStakingAmountInBounds,
    isStakingOperationAvailable,
    toStakingFormAmount,
    useApproximateInstantUnstakeAmount,
    useStakingAccountPosition,
    useStakingAmountBounds,
} from '@suite-common/earn-staking';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    WALLET_SDK_SOURCE_MOBILE,
    getSolanaUnstakeAmountBounds,
    selectAccountByKey,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { useForm, useWatch } from '@suite-native/forms';
import { useTranslate } from '@suite-native/intl';

import { useStakingFormOperation } from './useStakingFormOperation';
import { type EarnFormValues } from '../../utils/earn/earnFormSchema';
import { isNetworkFeeAboveAmount } from '../../utils/earn/isNetworkFeeAboveAmount';
import { unstakeFormValidationSchema } from '../../utils/staking/unstakeFormSchema';

export const useUnstakeForm = (accountKey: AccountKey, isSubmitted = false) => {
    const { translate } = useTranslate();
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const networkSymbol = account?.symbol;

    const { productId, position, totals, access } = useStakingAccountPosition(accountKey);
    const bounds = useStakingAmountBounds({ accountKey, productId, operation: 'unstake' });

    const maxAmount =
        networkSymbol === undefined || bounds === null
            ? undefined
            : formatStakingAmount({ amount: bounds.max, networkSymbol });

    const form = useForm<EarnFormValues>({
        validation: unstakeFormValidationSchema,
        mode: 'onTouched',
        context: {
            account,
            maxAmount,
            decimals: networkSymbol === undefined ? undefined : getNetwork(networkSymbol).decimals,
            translate,
        },
        defaultValues: { amount: '', fiat: '' },
    });

    const amountValue = useWatch({ control: form.control, name: 'amount' });

    const unstakeAmount =
        networkSymbol === undefined ? null : toStakingFormAmount(amountValue, networkSymbol);
    // Solana unstakes whole stake accounts or splits one; some amounts fit neither.
    const isUnstakeable =
        account !== null &&
        isStakingAmountInBounds(unstakeAmount, bounds) &&
        getSolanaUnstakeAmountBounds(account, amountValue) === null;

    const { fees, isFeeReady, feeInBaseUnits } = useStakingFormOperation({
        accountKey,
        stakeType: 'unstake',
        amount: isUnstakeable ? unstakeAmount : null,
        isEnabled: isUnstakeable && !isSubmitted,
    });

    const approximatedInstantEthAmount = useApproximateInstantUnstakeAmount({
        account,
        amount: amountValue,
        source: WALLET_SDK_SOURCE_MOBILE,
    });

    if (!account) return null;

    return {
        form,
        account,
        amountValue,
        stakedBalance: formatStakingAmount({
            amount: totals.staked,
            networkSymbol: account.symbol,
        }),
        maxAmount: maxAmount ?? '0',
        canClaim: isStakingOperationAvailable({ position, access, operation: 'withdraw' }),
        claimableAmount: formatStakingAmount({
            amount: totals.withdrawable,
            networkSymbol: account.symbol,
        }),
        showNetworkFeeWarning: isNetworkFeeAboveAmount({
            amount: amountValue,
            feeInBaseUnits,
            networkSymbol: account.symbol,
        }),
        approximatedInstantEthAmount,
        fees,
        isFeeReady,
    };
};
