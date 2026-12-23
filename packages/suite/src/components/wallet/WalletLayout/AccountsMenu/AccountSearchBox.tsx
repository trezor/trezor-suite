import { useRef } from 'react';

import { useTranslation } from '@suite/intl';
import { Icon, Input } from '@trezor/components';
import { MagnifyingGlassIcon } from '@trezor/icons';

type AccountSearchBoxProps = {
    value?: string;
    onChange: (value: string) => void;
    'data-testid': string;
};

export const AccountSearchBox = ({
    value,
    onChange,
    'data-testid': testId,
}: AccountSearchBoxProps) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const { translationString } = useTranslation();

    return (
        <Input
            value={value ?? ''}
            onChange={event => onChange(event.target.value)}
            leftContent={
                <Icon
                    as={MagnifyingGlassIcon}
                    size={16}
                    intent="neutral"
                    onClick={() => {
                        inputRef.current?.select();
                    }}
                    cursor="pointer"
                />
            }
            size="small"
            placeholder={translationString('TR_SEARCH')}
            aria-label={translationString('TR_GUIDE_KEYBOARD_SHORTCUTS_SEARCH_ACCOUNTS')}
            showClearButton
            onClear={() => {
                onChange('');
                inputRef.current?.focus();
            }}
            data-testid={testId}
            innerRef={inputRef}
            width="100%"
        />
    );
};
