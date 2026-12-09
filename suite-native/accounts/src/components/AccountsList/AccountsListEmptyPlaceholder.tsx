import { useSelector } from 'react-redux';

import { useRoute } from '@react-navigation/native';

import { selectIsDeviceConnected } from '@suite-common/device';
import { Box, PictogramTitleHeader, type PictogramTitleHeaderProps } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { ReceiveStackRoutes } from '@suite-native/navigation';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import {
    type NativeHiddenAccountsRootState,
    selectSelectedDeviceHiddenAccountCount,
} from '../../hiddenAccountsSelectors';
import { type NativeAccountsRootState } from '../../selectors';

const PLACEHOLDER_HEIGHT = 380;

type AccountsListEmptyPlaceholderProps = {
    isFilterEmpty?: boolean;
    /** The list leaves hidden accounts out, so it can be empty only because all are hidden. */
    areHiddenAccountsExcluded?: boolean;
};

const titleVariant = prepareNativeStyle(_ => ({
    justifyContent: 'center',
    alignItems: 'center',
    height: PLACEHOLDER_HEIGHT,
}));

export const AccountsListEmptyPlaceholder = ({
    isFilterEmpty,
    areHiddenAccountsExcluded = false,
}: AccountsListEmptyPlaceholderProps) => {
    const { applyStyle } = useNativeStyles();
    const route = useRoute();

    const isReceiveRoute =
        route.name === ReceiveStackRoutes.ReceiveAccounts ||
        route.name === ReceiveStackRoutes.ReceiveAddress;

    const isDeviceConnected = useSelector(selectIsDeviceConnected);
    const hiddenAccountCount = useSelector(
        (state: NativeHiddenAccountsRootState & NativeAccountsRootState) =>
            selectSelectedDeviceHiddenAccountCount(state),
    );

    const pictogramTitleHeaderProps: Omit<PictogramTitleHeaderProps, 'variant'> = (() => {
        if (!isFilterEmpty) {
            return {
                icon: 'magnifyingGlass',
                title: <Translation id="search.noResults" />,
            };
        }
        if (isReceiveRoute) {
            return {
                icon: 'arrowLineDown',
                title: <Translation id="moduleAccounts.emptyState.noAccountsTitle" />,
                titleVariant: 'headline-md',
                subtitle: <Translation id="moduleAccounts.emptyState.noAccountsReceiveSubtitle" />,
            };
        }

        return {
            icon: 'coins',
            title: <Translation id="moduleAccounts.emptyState.noAccountsTitle" />,
            titleVariant: 'headline-md',
            subtitle: (
                <Translation
                    id={
                        isDeviceConnected
                            ? 'moduleAccounts.emptyState.addSubtitle'
                            : 'moduleAccounts.emptyState.noAccountsSubtitle'
                    }
                />
            ),
        };
    })();

    // Every account is hidden, not missing: the toggle below the list shows them.
    if (areHiddenAccountsExcluded && hiddenAccountCount > 0) return null;

    return (
        <Box style={applyStyle(titleVariant)}>
            <PictogramTitleHeader variant="info" {...pictogramTitleHeaderProps} />
        </Box>
    );
};
