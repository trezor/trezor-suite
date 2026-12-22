import { useCallback } from 'react';

import { useNavigation } from '@react-navigation/native';

import { type CloseActionType } from '../navigators';
import { HeaderIconButton } from './SideNavigation';

type GoBackIconProps = {
    closeActionType?: CloseActionType;
    closeAction?: () => void;
    testID?: string;
};

export const GoBackIcon = ({ closeActionType = 'back', closeAction, testID }: GoBackIconProps) => {
    const navigation = useNavigation();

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
            iconName={closeActionType === 'back' ? 'caretLeft' : 'x'}
            onPress={handleGoBack}
        />
    );
};
