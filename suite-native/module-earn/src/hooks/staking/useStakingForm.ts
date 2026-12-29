import { useSelector } from 'react-redux';

import {
    type StakingRootState,
    formatStakingAmount,
    isStakingAmountInBounds,
    selectStakeableStakingProductDescriptorBySymbol,
    toStakingFormAmount,
    useStakingAmountBounds,
} from '@suite-common/earn-staking';
import { useFormatters } from '@suite-common/formatters';
import { getNetwork } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { useForm, useWatch } from '@suite-native/forms';
import { useTranslate } from '@suite-native/intl';

import { useStakingFormOperation } from './useStakingFormOperation';
import { type EarnFormValues, earnFormValidationSchema } from '../../utils/earn/earnFormSchema';

export const useStakingForm = (accountKey: AccountKey, isSubmitted = false) => {
    const { translate } = useTranslate();
    const { CryptoAmountFormatter } = useFormatters();
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const networkSymbol = account?.symbol;

    const descriptor = useSelector((state: StakingRootState) =>
        networkSymbol === undefined
            ? null
            : selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol),
    );
    const bounds = useStakingAmountBounds({
        accountKey,
        productId: descriptor?.id ?? null,
        operation: 'stake',
    });

    const limits =
        networkSymbol === undefined || descriptor === null || bounds === null
            ? null
            : {
                  minAmount: formatStakingAmount({ amount: bounds.min, networkSymbol }),
                  maxAmount: formatStakingAmount({ amount: bounds.max, networkSymbol }),
                  maxStakeAmount: formatStakingAmount({
                      amount: descriptor.limits.maxStakeAmount,
                      networkSymbol,
                  }),
              };

    const form = useForm<EarnFormValues>({
        validation: earnFormValidationSchema,
        mode: 'onTouched',
        context: {
            symbol: networkSymbol,
            availableBalance: account
                ? formatNetworkAmount(account.availableBalance, account.symbol)
                : undefined,
            ...limits,
            decimals: networkSymbol === undefined ? undefined : getNetwork(networkSymbol).decimals,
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

    const stakeAmount =
        networkSymbol === undefined ? null : toStakingFormAmount(amountValue, networkSymbol);
    const isStakeable = isStakingAmountInBounds(stakeAmount, bounds);

    const operation = useStakingFormOperation({
        accountKey,
        stakeType: 'stake',
        amount: isStakeable ? stakeAmount : null,
        isEnabled: isStakeable && !isSubmitted,
    });

    if (!account) return null;

    return {
        form,
        amountValue,
        account,
        maxAmount: limits?.maxAmount ?? '0',
        ...operation,
    };
};
