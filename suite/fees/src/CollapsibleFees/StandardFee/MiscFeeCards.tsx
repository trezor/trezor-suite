import { useSelector } from 'react-redux';

import { BaseCurrencyValue } from '@suite/amount';
import { Translation } from '@suite/intl';
import { type FeesRootState, selectAreFeesLoading } from '@suite-common/wallet-core';
import { getFeeUnits } from '@suite-common/wallet-utils';
import { Text } from '@trezor/components';

import { FeeCard, type FeeCardAppearance } from './FeeCard';
import { FeeCardsWrapper } from './StandardFee.styles';
import { feeLevelTranslationMap } from './constants';
import { type FeeOptionType } from './hooks/useNetworkFeeOptions';
import { useFeesContext } from '../../context/FeesContext';

type MiscFeeCardsProps = {
    feeOptions: FeeOptionType[];
    feeCardAppearance?: FeeCardAppearance;
};

// Solana, Ripple, Cardano and other networks with only one option
export const MiscFeeCards = ({ feeOptions, feeCardAppearance }: MiscFeeCardsProps) => {
    const { networkType, networkSymbol, changeFeeLevel, isComposing } = useFeesContext();
    const areFeesLoading = useSelector((state: FeesRootState) =>
        selectAreFeesLoading(state, networkSymbol),
    );

    const isSolanaNetwork = networkType === 'solana';
    const fee = feeOptions[0];

    if (!fee) return null;

    const shouldShowCurrentFee = !isSolanaNetwork || fee.networkAmount;
    const feeAmount = isSolanaNetwork ? fee.feePerTx : fee.feePerUnit;

    return (
        <FeeCardsWrapper data-testid="@wallet/fee-details">
            <FeeCard
                {...feeCardAppearance}
                value={fee.value}
                isSelected={true}
                changeFeeLevel={changeFeeLevel}
                isLoading={areFeesLoading || isComposing}
                topLeftChild={
                    <span data-testid={`@fee-card/${fee.value}`}>
                        <Translation id={feeLevelTranslationMap[fee.value]} />
                    </span>
                }
                bottomLeftChild={
                    <BaseCurrencyValue
                        disableHiddenPlaceholder
                        amount={fee.networkAmount || ''}
                        symbol={networkSymbol}
                        showApproximationIndicator
                    />
                }
                bottomRightChild={
                    shouldShowCurrentFee && (
                        <Text
                            data-testid="@wallet/misc-fee-amount"
                            intent="neutral"
                            priority="secondary"
                        >
                            {feeAmount} {getFeeUnits(networkType)}
                        </Text>
                    )
                }
            />
        </FeeCardsWrapper>
    );
};
