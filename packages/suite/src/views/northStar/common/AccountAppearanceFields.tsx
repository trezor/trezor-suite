import { type KeyboardEvent } from 'react';

import styled from 'styled-components';

import { Translation, useTranslation } from '@suite/intl';
import { Column, Icon, Input, Row } from '@trezor/components';

import { AppearanceChoiceGroup } from './AppearanceChoiceGroup';
import { MULTICHAIN_ACCOUNT_ICON_COMPONENTS, MultichainAccountTile } from './MultichainAccountTile';
import {
    MULTICHAIN_ACCOUNT_ICON_LABELS,
    getMultichainAccountColourLabel,
} from './accountAppearanceLabels';
import {
    MULTICHAIN_ACCOUNT_COLOURS,
    MULTICHAIN_ACCOUNT_ICONS,
    type MultichainAccountIcon,
} from '../multichainAccounts/multichainAccountTypes';

const MAX_NAME_LENGTH = 40;

const Swatch = styled.span<{ $colour: string }>`
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: ${({ $colour }) => $colour};
`;

type AccountAppearanceFieldsProps = {
    name: string;
    icon: MultichainAccountIcon;
    colour: string;
    onNameChange: (name: string) => void;
    onIconChange: (icon: MultichainAccountIcon) => void;
    onColourChange: (colour: string) => void;
    /** Enter in the name field, so the form can be finished without reaching for the button. */
    onSubmit?: () => void;
};

/** Name, icon and colour of a multi-chain account, for creating one and for editing one. */
export const AccountAppearanceFields = ({
    name,
    icon,
    colour,
    onNameChange,
    onIconChange,
    onColourChange,
    onSubmit,
}: AccountAppearanceFieldsProps) => {
    const { translationString } = useTranslation();

    const handleNameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        // Enter also confirms a word in an input method editor, which must not submit the form.
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            onSubmit?.();
        }
    };

    const getColourLabel = (option: string) => {
        const label = getMultichainAccountColourLabel(option);

        return label === undefined ? option : translationString(label);
    };

    return (
        <Column gap={20} alignItems="stretch">
            <Row gap={12}>
                <MultichainAccountTile icon={icon} colour={colour} />
                <Input
                    value={name}
                    size="small"
                    maxLength={MAX_NAME_LENGTH}
                    aria-label={translationString('TR_NS_ACCOUNT_NAME')}
                    placeholder={translationString('TR_NS_ACCOUNT_NAME')}
                    onChange={event => onNameChange(event.target.value)}
                    onKeyDown={handleNameKeyDown}
                    data-testid="@north-star/account-appearance/name"
                />
            </Row>
            <AppearanceChoiceGroup
                label={<Translation id="TR_NS_ACCOUNT_ICON" />}
                options={MULTICHAIN_ACCOUNT_ICONS}
                value={icon}
                getOptionLabel={option => translationString(MULTICHAIN_ACCOUNT_ICON_LABELS[option])}
                renderOption={option => (
                    <Icon as={MULTICHAIN_ACCOUNT_ICON_COMPONENTS[option]} size={20} />
                )}
                onChange={onIconChange}
                data-testid="@north-star/account-appearance/icons"
            />
            <AppearanceChoiceGroup
                label={<Translation id="TR_NS_ACCOUNT_COLOUR" />}
                options={MULTICHAIN_ACCOUNT_COLOURS}
                value={colour}
                getOptionLabel={getColourLabel}
                renderOption={option => <Swatch $colour={option} />}
                onChange={onColourChange}
                data-testid="@north-star/account-appearance/colours"
            />
        </Column>
    );
};
