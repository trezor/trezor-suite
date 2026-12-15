import { type ReactNode } from 'react';
import {
    type EntryExitAnimationFunction,
    FadeOut,
    useSharedValue,
    withDelay,
    withTiming,
} from 'react-native-reanimated';

import { type DeviceKey } from '@suite-common/suite-types';
import { AnimatedView, Box, HStack, IconButton, Text } from '@suite-native/atoms';
import { type AddCoinFlowType, type CloseActionType, GoBackIcon } from '@suite-native/navigation';
import { SEARCH_INPUT_ANIMATION_DURATION, SearchForm } from '@suite-native/search';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AddAccountButton } from './AddAccountsButton';
import { type NetworkFilter, NetworkFilterButton } from './NetworkFilterButton';

export type SearchableAccountsListHeaderProps = {
    deviceKey: DeviceKey | undefined;
    title: ReactNode;
    onSearchInputChange: (value: string) => void;
    isSearchActive: boolean;
    onSearchActiveChange: (value: boolean) => void;
    flowType?: AddCoinFlowType;
    closeActionType?: CloseActionType;
    closeAction?: () => void;
    onAddAccount?: () => void;
    networkFilter: NetworkFilter;
    hideNetworkFilter?: boolean;
    noPaddingTop?: boolean;
};

const HEADER_ANIMATION_DURATION = 100;
const ICON_SIZE = 40;

const titleStyle = prepareNativeStyle(() => ({ flexShrink: 1 }));

const sideActionsStyle = prepareNativeStyle(({ spacings }) => ({
    minWidth: 2 * ICON_SIZE + spacings.sp8,
}));

const searchFormContainerStyle = prepareNativeStyle<{ noPaddingTop: boolean }>(
    ({ spacings }, { noPaddingTop }) => ({
        marginHorizontal: spacings.sp16,
        marginBottom: spacings.sp16,
        paddingTop: noPaddingTop ? 0 : spacings.sp8,
    }),
);

export const SearchableAccountsListHeader = ({
    deviceKey,
    title,
    onSearchInputChange,
    isSearchActive,
    onSearchActiveChange,
    flowType,
    closeActionType,
    closeAction,
    onAddAccount,
    networkFilter,
    hideNetworkFilter = false,
    noPaddingTop = false,
}: SearchableAccountsListHeaderProps) => {
    const isFirstRender = useSharedValue(true);
    const { applyStyle } = useNativeStyles();

    const handleHideFilter = () => {
        onSearchActiveChange(false);
        onSearchInputChange('');
    };

    const enteringFadeInAnimation: EntryExitAnimationFunction = () => {
        'worklet';

        // This fade in animation is not triggered on the first render. Triggered only on
        // subsequent renders while the user is switching between the header and AccountsSearchForm.
        const initialValues = {
            opacity: isFirstRender.value ? 1 : 0,
        };
        isFirstRender.value = false;

        return {
            initialValues,
            animations: {
                opacity: withDelay(
                    // Delayed to start right after the AccountsSearchForm exit animation finishes.
                    SEARCH_INPUT_ANIMATION_DURATION,
                    withTiming(1, { duration: HEADER_ANIMATION_DURATION }),
                ),
            },
        };
    };

    return (
        <Box style={applyStyle(searchFormContainerStyle, { noPaddingTop })}>
            {isSearchActive ? (
                <SearchForm
                    placeholder="accounts.searchForm.searchAccountsPlaceholder"
                    onPressCancel={handleHideFilter}
                    onInputChange={onSearchInputChange}
                />
            ) : (
                <AnimatedView
                    entering={enteringFadeInAnimation}
                    exiting={FadeOut.duration(HEADER_ANIMATION_DURATION)}
                >
                    <HStack alignItems="center">
                        <HStack
                            flex={1}
                            alignItems="center"
                            spacing="sp8"
                            style={applyStyle(sideActionsStyle)}
                        >
                            {closeActionType && (
                                <GoBackIcon
                                    closeActionType={closeActionType}
                                    closeAction={closeAction}
                                />
                            )}
                            <IconButton
                                iconName="magnifyingGlass"
                                onPress={() => onSearchActiveChange(true)}
                                size="medium"
                                intent="neutral"
                                priority="secondary"
                            />
                        </HStack>
                        <Text
                            variant="body-md-strong"
                            numberOfLines={1}
                            style={applyStyle(titleStyle)}
                        >
                            {title}
                        </Text>
                        <HStack
                            flex={1}
                            justifyContent="flex-end"
                            alignItems="center"
                            spacing="sp8"
                            style={applyStyle(sideActionsStyle)}
                        >
                            {!hideNetworkFilter && (
                                <NetworkFilterButton deviceKey={deviceKey} filter={networkFilter} />
                            )}
                            {flowType && (
                                <AddAccountButton
                                    deviceKey={deviceKey}
                                    flowType={flowType}
                                    onPress={onAddAccount}
                                    testID="@myAssets/addAccountButton"
                                />
                            )}
                        </HStack>
                    </HStack>
                </AnimatedView>
            )}
        </Box>
    );
};
