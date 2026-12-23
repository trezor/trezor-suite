import { type ReactNode } from 'react';
import {
    type EntryExitAnimationFunction,
    FadeOut,
    useSharedValue,
    withDelay,
    withTiming,
} from 'react-native-reanimated';

import { AnimatedView, Box, HStack, Text, ToolbarIconButton } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import {
    type AddCoinFlowType,
    type CloseActionType,
    GoBackIcon,
    SideActionGroup,
    useScreenFloatingInsets,
} from '@suite-native/navigation';
import { SEARCH_INPUT_ANIMATION_DURATION, SearchForm } from '@suite-native/search';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { AddAccountButton } from './AddAccountsButton';
import { type NetworkFilter, NetworkFilterButton } from './NetworkFilterButton';

export type SearchableAccountsListHeaderProps = {
    title: ReactNode;
    isSectionHeader: boolean;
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

const sectionTitleStyle = prepareNativeStyle(() => ({ flex: 1 }));
const titleStyle = prepareNativeStyle(() => ({ flexShrink: 1 }));

const sideActionsStyle = prepareNativeStyle(({ spacings }) => ({
    minWidth: 2 * ICON_SIZE + spacings.sp8,
}));

const searchFormContainerStyle = prepareNativeStyle<{ noPaddingTop: boolean; topInset: number }>(
    ({ spacings }, { noPaddingTop, topInset }) => ({
        marginHorizontal: spacings.sp16,
        marginBottom: spacings.sp16,
        paddingTop: topInset + (noPaddingTop ? 0 : spacings.sp8),
    }),
);

export const SearchableAccountsListHeader = ({
    title,
    isSectionHeader,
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
    const { top: topInset } = useScreenFloatingInsets();
    const { applyStyle } = useNativeStyles();
    const { translate } = useTranslate();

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

    const searchButton = (
        <SideActionGroup slot={closeActionType ? 1 : 0}>
            <ToolbarIconButton
                iconName="magnifyingGlass"
                accessibilityLabel={translate('generic.buttons.search')}
                onPress={() => onSearchActiveChange(true)}
            />
        </SideActionGroup>
    );
    const tools = (
        <SideActionGroup slot={closeActionType ? 2 : 1} isInlineWhenTight>
            {!hideNetworkFilter && <NetworkFilterButton filter={networkFilter} />}
            {flowType && (
                <AddAccountButton
                    flowType={flowType}
                    onPress={onAddAccount}
                    testID="@myAssets/addAccountButton"
                />
            )}
        </SideActionGroup>
    );

    if (isSectionHeader) {
        return (
            <HStack alignItems="center" marginBottom="sp16">
                <Text
                    variant="headline-sm"
                    color="contentNeutral"
                    style={applyStyle(sectionTitleStyle)}
                >
                    {title}
                </Text>
                {searchButton}
                {tools}
            </HStack>
        );
    }

    return (
        <Box style={applyStyle(searchFormContainerStyle, { noPaddingTop, topInset })}>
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
                            {searchButton}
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
                            {tools}
                        </HStack>
                    </HStack>
                </AnimatedView>
            )}
        </Box>
    );
};
