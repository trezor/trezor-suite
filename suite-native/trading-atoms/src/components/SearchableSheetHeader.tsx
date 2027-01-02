import { type ReactNode, useState } from 'react';
import { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { AnimatedView, BottomSheetGrabber, VStack } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { BottomSheetSearchInputWithCancel } from './BottomSheetSearchInputWithCancel';
import { SheetHeaderTitle } from './SheetHeaderTitle';

export type SearchableSheetHeaderProps = {
    onClose: () => void;
    title: ReactNode;
    onFilterChange?: (value: string) => void;
    searchInputPlaceholder?: string;
    searchInputTestId?: string;
};

export const FOCUS_ANIMATION_DURATION = 300 as const;

const noOp = () => {};

const wrapperStyle = prepareNativeStyle(({ spacings }) => ({
    padding: spacings.sp16,
    gap: spacings.sp16,
}));

export const SearchableSheetHeader = ({
    onClose,
    title,
    onFilterChange = noOp,
    searchInputTestId,
    searchInputPlaceholder,
}: SearchableSheetHeaderProps) => {
    const { applyStyle } = useNativeStyles();
    const { translate } = useTranslate();

    const [isFilterActive, setIsFilterActive] = useState(false);

    return (
        <VStack style={applyStyle(wrapperStyle)}>
            <BottomSheetGrabber />
            <AnimatedView layout={LinearTransition.duration(FOCUS_ANIMATION_DURATION)}>
                {!isFilterActive && (
                    <AnimatedView
                        entering={FadeIn.duration(FOCUS_ANIMATION_DURATION)}
                        exiting={FadeOut.duration(FOCUS_ANIMATION_DURATION)}
                    >
                        <SheetHeaderTitle
                            rightButtonIcon="x"
                            onRightButtonPress={onClose}
                            rightButtonA11yLabel={translate('generic.buttons.close')}
                        >
                            {title}
                        </SheetHeaderTitle>
                    </AnimatedView>
                )}
            </AnimatedView>
            <AnimatedView layout={LinearTransition.duration(FOCUS_ANIMATION_DURATION)}>
                <BottomSheetSearchInputWithCancel
                    onChange={onFilterChange}
                    onFocus={() => setIsFilterActive(true)}
                    onBlur={() => setIsFilterActive(false)}
                    // Without the prop, the input would get an empty string and erase typed text.
                    value={undefined}
                    placeholder={searchInputPlaceholder}
                    testId={searchInputTestId}
                />
            </AnimatedView>
        </VStack>
    );
};
