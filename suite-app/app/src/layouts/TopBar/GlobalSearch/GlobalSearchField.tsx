import { type ChangeEvent, type KeyboardEvent, type RefObject } from 'react';

import styled from 'styled-components';

import { useTranslation } from '@suite/intl';
import { Icon, ShortcutBadge, commonFocusStyles } from '@trezor/components';
import { MagnifyingGlassIcon } from '@trezor/icons';
import { typography } from '@trezor/theme';

const Field = styled.label`
    display: flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    padding: 0 8px 0 12px;
    border-radius: 10px;
    background: ${({ theme }) => theme.elementFillNeutralSoft};
    color: ${({ theme }) => theme.contentSecondary};
    cursor: text;

    &:focus-within {
        ${commonFocusStyles}
    }
`;

const Input = styled.input`
    ${typography['body-sm']}
    flex: 1;
    min-width: 0;
    padding: 0;
    border: 0;
    outline: 0;
    background: none;
    color: ${({ theme }) => theme.contentPrimary};

    &::placeholder {
        color: ${({ theme }) => theme.contentSecondary};
    }
`;

type GlobalSearchFieldProps = {
    inputRef: RefObject<HTMLInputElement | null>;
    query: string;
    isExpanded: boolean;
    onQueryChange: (query: string) => void;
    onFocus: () => void;
    onBlur: () => void;
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
};

export const GlobalSearchField = ({
    inputRef,
    query,
    isExpanded,
    onQueryChange,
    onFocus,
    onBlur,
    onKeyDown,
}: GlobalSearchFieldProps) => {
    const { translationString } = useTranslation();
    const placeholder = translationString('TR_GLOBAL_SEARCH_PLACEHOLDER');

    const handleChange = (event: ChangeEvent<HTMLInputElement>) =>
        onQueryChange(event.target.value);

    return (
        <Field>
            <Icon as={MagnifyingGlassIcon} size={16} pointerEvents="none" />
            <Input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded={isExpanded}
                aria-controls="global-search-results"
                aria-label={placeholder}
                placeholder={placeholder}
                value={query}
                autoComplete="off"
                spellCheck={false}
                onChange={handleChange}
                onFocus={onFocus}
                onBlur={onBlur}
                onKeyDown={onKeyDown}
                data-testid="@global-search/input"
            />
            <ShortcutBadge shortcut={['MOD', 'KEY_K']} />
        </Field>
    );
};
