import { useCallback } from 'react';

import { useNavigation } from '@react-navigation/native';

import { useTranslate } from '@suite-native/intl';

import { type CloseActionType } from '../navigators';
import { HeaderIconButton } from './SideBar/HeaderIconButton';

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
        <HeaderIconButton
            testID={testID}
            iconName={isBackAction ? 'caretLeft' : 'x'}
            accessibilityLabel={translate(
                isBackAction ? 'generic.buttons.goBack' : 'generic.buttons.close',
            )}
            onPress={handleGoBack}
        />
    );
};
