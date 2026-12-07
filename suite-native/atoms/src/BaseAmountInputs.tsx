import { type ReactNode, useRef } from 'react';
import { LinearTransition } from 'react-native-reanimated';

import { useDisplayBaseCurrency } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AnimatedView } from './Animated/AnimatedView';
import {
    AnimatedDoubleInput,
    type RenderInputProps,
} from './AnimatedDoubleView/AnimatedDoubleInput';
import { type ActiveView } from './AnimatedDoubleView/AnimatedDoubleView';
import { type InputType } from './Input/Input';
import { HStack, VStack } from './Stack';

export type BaseAmountInputsProps = {
    symbol: NetworkSymbol;
    onInputSwitch?: (activeView: ActiveView) => void;
    renderTopRow: () => ReactNode;
    renderCryptoInput: (props: RenderInputProps) => ReactNode;
    renderFiatInput?: (props: RenderInputProps) => ReactNode;
    renderErrorMessage?: (isFiatDisplayed: boolean) => ReactNode;
    unfocusedOffset?: number;
    wrapperHeight?: number;
};

export const BaseAmountInputs = ({
    symbol,
    onInputSwitch,
    renderTopRow,
    renderCryptoInput,
    renderFiatInput,
    renderErrorMessage,
    unfocusedOffset,
    wrapperHeight,
}: BaseAmountInputsProps) => {
    const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(symbol);
    const shouldShowFiatInput = shallDisplayBaseCurrency && renderFiatInput !== undefined;
    const singleInputRef = useRef<InputType | null>(null);

    return (
        <VStack spacing="sp12">
            <AnimatedView layout={LinearTransition}>
                <HStack flex={1} justifyContent="space-between" alignItems="center">
                    {renderTopRow()}
                </HStack>
            </AnimatedView>
            {shouldShowFiatInput ? (
                <AnimatedDoubleInput
                    renderPrimary={props => renderCryptoInput(props)}
                    renderSecondary={renderFiatInput}
                    onInputSwitch={onInputSwitch}
                    unfocusedOffset={unfocusedOffset}
                    wrapperHeight={wrapperHeight}
                />
            ) : (
                renderCryptoInput({ inputRef: singleInputRef })
            )}
            {renderErrorMessage?.(shouldShowFiatInput)}
        </VStack>
    );
};
