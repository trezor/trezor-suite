import { type ComponentProps, type ReactElement, useCallback, useRef, useState } from 'react';

import { Box, ScreenHeaderWrapper } from '@suite-native/atoms';
import { type Translation, useTranslate } from '@suite-native/intl';
import {
    type CloseActionType,
    DynamicScreenHeader,
    HeaderIconButton,
} from '@suite-native/navigation';

import { SearchForm } from '../components/SearchForm';

type ScreenHeaderSearchProps = {
    title: ReactElement<ComponentProps<typeof Translation>>;
    subtitle?: ReactElement<ComponentProps<typeof Translation>>;
    closeActionType?: CloseActionType;
    isCompactOnly?: boolean;
    onSearchUsed?: () => void;
};

export const useScreenHeaderSearch = ({
    onSearchUsed,
    ...headerProps
}: ScreenHeaderSearchProps) => {
    const { translate } = useTranslate();
    const [isSearchActive, setIsSearchActive] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const onSearchUsedCalledRef = useRef(false);

    const onPressCancel = useCallback(() => {
        setIsSearchActive(false);
        onSearchUsedCalledRef.current = false;
    }, []);

    const onInputChange = useCallback(
        (value: string) => {
            setSearchQuery(value);
            if (!!value && onSearchUsed && !onSearchUsedCalledRef.current) {
                onSearchUsed();
                onSearchUsedCalledRef.current = true;
            }
        },
        [onSearchUsed],
    );

    const header = isSearchActive ? (
        <ScreenHeaderWrapper>
            <Box flex={1}>
                <SearchForm onPressCancel={onPressCancel} onInputChange={onInputChange} />
            </Box>
        </ScreenHeaderWrapper>
    ) : (
        <DynamicScreenHeader
            {...headerProps}
            rightIcon={
                <HeaderIconButton
                    iconName="magnifyingGlass"
                    accessibilityLabel={translate('generic.buttons.search')}
                    onPress={() => setIsSearchActive(true)}
                />
            }
        />
    );

    return {
        header,
        searchQuery,
    };
};
