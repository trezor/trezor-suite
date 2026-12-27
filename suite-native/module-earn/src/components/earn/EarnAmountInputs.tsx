import { useState } from 'react';

import { type AccountKey } from '@suite-common/wallet-types';
import { type ActiveView, BaseAmountInputs, Text, VStack } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnAmountErrorMessage } from './EarnAmountErrorMessage';
import { EarnCryptoAmountInput } from './EarnCryptoAmountInput';
import { EarnFiatAmountInput } from './EarnFiatAmountInput';
import { EarnMaxButton, type EarnMaxButtonVariant } from './EarnMaxButton';
import { EarnWithdrawalFeesBanner } from './EarnWithdrawalFeesBanner';
import { AMOUNT_INPUT_UNFOCUSED_OFFSET, AMOUNT_INPUT_WRAPPER_HEIGHT } from '../../constants';

type EarnAmountInputsProps = {
    accountKey: AccountKey;
    symbol: NetworkSymbol;
    maxButtonVariant?: EarnMaxButtonVariant;
    isWithdrawalFeesBannerVisible?: boolean;
    onCurrencyChange?: (activeView: ActiveView) => void;
};

export const EarnAmountInputs = ({
    accountKey,
    symbol,
    maxButtonVariant,
    isWithdrawalFeesBannerVisible = true,
    onCurrencyChange,
}: EarnAmountInputsProps) => {
    const { translate } = useTranslate();
    const [isMaxSelected, setIsMaxSelected] = useState(false);
    const amountLabel = translate('generic.amount');

    return (
        <VStack spacing="sp12">
            <BaseAmountInputs
                symbol={symbol}
                onInputSwitch={onCurrencyChange}
                unfocusedOffset={AMOUNT_INPUT_UNFOCUSED_OFFSET}
                wrapperHeight={AMOUNT_INPUT_WRAPPER_HEIGHT}
                renderTopRow={() => (
                    <>
                        <Text variant="body-sm">{amountLabel}</Text>
                        <EarnMaxButton
                            accountKey={accountKey}
                            symbol={symbol}
                            isChecked={isMaxSelected}
                            onChange={setIsMaxSelected}
                            variant={maxButtonVariant}
                        />
                    </>
                )}
                renderCryptoInput={({ onPress, isDisabled, inputRef }) => (
                    <EarnCryptoAmountInput
                        symbol={symbol}
                        accessibilityLabel={amountLabel}
                        inputRef={inputRef}
                        isDisabled={isMaxSelected || isDisabled}
                        onPress={onPress}
                    />
                )}
                renderFiatInput={({ onPress, isDisabled, inputRef }) => (
                    <EarnFiatAmountInput
                        symbol={symbol}
                        inputRef={inputRef}
                        isDisabled={isMaxSelected || isDisabled}
                        onPress={onPress}
                    />
                )}
                renderErrorMessage={isFiatDisplayed => (
                    <EarnAmountErrorMessage isFiatDisplayed={isFiatDisplayed} />
                )}
            />
            {isWithdrawalFeesBannerVisible && (
                <EarnWithdrawalFeesBanner
                    accountKey={accountKey}
                    symbol={symbol}
                    isMaxSelected={isMaxSelected}
                />
            )}
        </VStack>
    );
};
