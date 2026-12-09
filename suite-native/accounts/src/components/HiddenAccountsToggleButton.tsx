import { useSelector } from 'react-redux';

import { Box, Button } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import {
    type NativeHiddenAccountsRootState,
    selectSelectedDeviceHiddenAccountCount,
} from '../hiddenAccountsSelectors';
import { type NativeAccountsRootState } from '../selectors';

type HiddenAccountsToggleButtonProps = {
    areHiddenAccountsShown: boolean;
    onToggle: () => void;
};

export const HiddenAccountsToggleButton = ({
    areHiddenAccountsShown,
    onToggle,
}: HiddenAccountsToggleButtonProps) => {
    const hiddenAccountCount = useSelector(
        (state: NativeHiddenAccountsRootState & NativeAccountsRootState) =>
            selectSelectedDeviceHiddenAccountCount(state),
    );

    if (hiddenAccountCount === 0) return null;

    return (
        <Box alignItems="center" paddingBottom="sp16">
            <Button
                size="medium"
                intent="neutral"
                priority="secondary"
                iconLeft={areHiddenAccountsShown ? 'eyeSlash' : 'eye'}
                onPress={onToggle}
                testID="@accountList/hidden-accounts-toggle"
            >
                {areHiddenAccountsShown ? (
                    <Translation id="moduleAccountManagement.accountsScreen.hiddenAccounts.hideButton" />
                ) : (
                    <Translation
                        id="moduleAccountManagement.accountsScreen.hiddenAccounts.showButton"
                        values={{ count: hiddenAccountCount }}
                    />
                )}
            </Button>
        </Box>
    );
};
