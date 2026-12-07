import { useCallback } from 'react';

import { useNavigation } from '@react-navigation/native';

import { ToolbarIconButton } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';

import { type CloseActionType } from '../navigators';
import { SideActionGroup } from './SideBar/SideActionGroup';

type GoBackIconProps = {
    closeActionType?: CloseActionType;
    closeAction?: () => void;
    testID?: string;
};

export const GoBackIcon = ({ closeActionType = 'back', closeAction, testID }: GoBackIconProps) => {
    const navigation = useNavigation();
    const { translate } = useTranslate();
    const isBackAction = closeActionType === 'back';

    const handleGoBack = useCallback(() => {
        if (closeAction) {
            closeAction();
        } else if (navigation.canGoBack()) {
            navigation.goBack();
        }
    }, [closeAction, navigation]);

    return (
        <SideActionGroup slot={0}>
            <ToolbarIconButton
                testID={testID}
                iconName={isBackAction ? 'caretLeft' : 'x'}
                priority="tertiary"
                accessibilityLabel={translate(
                    isBackAction ? 'generic.buttons.goBack' : 'generic.buttons.close',
                )}
                onPress={handleGoBack}
            />
        </SideActionGroup>
    );
};
