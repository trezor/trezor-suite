import { type ReactNode, useEffect } from 'react';

import type { AccountKey, FormState } from '@suite-common/wallet-types';
import type { GeneralPrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { CustomFeeContent } from './CustomFeeContent';
import { type CustomFeeLevelBuilder, useCustomFee } from '../../../hooks/fees/useCustomFee';

export type CustomFeeTabContentProps = {
    accountKey: AccountKey;
    symbol: NetworkSymbol;
    formDraft: FormState | null | undefined;
    getCustomFeeLevel?: CustomFeeLevelBuilder;
    onFeeLevelsChange: (feeLevels: GeneralPrecomposedLevels | undefined) => void;
    onSubmittableChange: (isSubmittable: boolean) => void;
};

export const CustomFeeTabContent = ({
    accountKey,
    symbol,
    formDraft,
    getCustomFeeLevel,
    onSubmittableChange,
    onFeeLevelsChange,
}: CustomFeeTabContentProps): ReactNode => {
    const { feeValue, isFeeLoading, errorMessage, isSubmittable, feeLevels } = useCustomFee({
        accountKey,
        formState: formDraft,
        getCustomFeeLevel,
    });

    useEffect(() => {
        onSubmittableChange(isSubmittable);
        onFeeLevelsChange(feeLevels);
    }, [isSubmittable, onSubmittableChange, onFeeLevelsChange, feeLevels]);

    return (
        <CustomFeeContent
            symbol={symbol}
            feeValue={feeValue}
            isFeeLoading={isFeeLoading}
            errorMessage={errorMessage}
        />
    );
};
