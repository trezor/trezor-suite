import { type AccountKey, type FeeLevelLabel, type FormState } from '@suite-common/wallet-types';
import { type CustomFeeParams, FeesContent } from '@suite-native/transaction-management';
import { type GeneralPrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

type FeeOptionsSectionProps = {
    accountKey: AccountKey;
    feeLevels: GeneralPrecomposedLevels;
    symbol: NetworkSymbol;
    areFeesLoading: boolean;
    selectedFeeLevel: FeeLevelLabel;
    onSelectedFeeLevel: (feeLevel: FeeLevelLabel) => void;
    onCustomFeeSet: (customFeeParams: CustomFeeParams) => void;
    formDraft: FormState | undefined;
};

export const FeeOptionsSection = ({
    accountKey,
    feeLevels,
    symbol,
    areFeesLoading,
    selectedFeeLevel,
    onSelectedFeeLevel,
    onCustomFeeSet,
    formDraft,
}: FeeOptionsSectionProps) => (
    <FeesContent
        accountKey={accountKey}
        feeLevels={feeLevels}
        symbol={symbol}
        areFeesLoading={areFeesLoading}
        selectedFeeLevel={selectedFeeLevel}
        onSelectedFeeLevel={onSelectedFeeLevel}
        onCustomFeeSet={onCustomFeeSet}
        formDraft={formDraft}
        networkType="stellar"
    />
);
