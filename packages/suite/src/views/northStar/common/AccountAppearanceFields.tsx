import styled from 'styled-components';

import { Translation, useTranslation } from '@suite/intl';
import { Column, Icon, Input, Row, Text } from '@trezor/components';

import { MULTICHAIN_ACCOUNT_ICON_COMPONENTS, MultichainAccountTile } from './MultichainAccountTile';
import {
    MULTICHAIN_ACCOUNT_COLOURS,
    MULTICHAIN_ACCOUNT_ICONS,
    type MultichainAccountIcon,
} from '../multichainAccounts/multichainAccountTypes';

const MAX_NAME_LENGTH = 40;

const Choice = styled.button<{ $isSelected: boolean }>`
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border-radius: 10px;
    border: 2px solid
        ${({ $isSelected, theme }) => ($isSelected ? theme.contentPrimary : 'transparent')};
    background: ${({ theme }) => theme.surfaceFillSunken};
    cursor: pointer;

    &:focus-visible {
        outline: 2px solid ${({ theme }) => theme.elementBorderFocusRing};
        outline-offset: 2px;
    }
`;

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
};

/** Name, icon and colour of a multi-chain account, for creating one and for editing one. */
export const AccountAppearanceFields = ({
    name,
    icon,
    colour,
    onNameChange,
    onIconChange,
    onColourChange,
}: AccountAppearanceFieldsProps) => {
    const { translationString } = useTranslation();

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
                    data-testid="@north-star/account-appearance/name"
                />
            </Row>
            <Column gap={8} alignItems="flex-start">
                <Text typographyStyle="body-sm" color="contentSecondary">
                    <Translation id="TR_NS_ACCOUNT_ICON" />
                </Text>
                <Row gap={8} flexWrap="wrap">
                    {MULTICHAIN_ACCOUNT_ICONS.map(option => (
                        <Choice
                            key={option}
                            type="button"
                            aria-label={option}
                            aria-pressed={option === icon}
                            $isSelected={option === icon}
                            onClick={() => onIconChange(option)}
                        >
                            <Icon as={MULTICHAIN_ACCOUNT_ICON_COMPONENTS[option]} size={20} />
                        </Choice>
                    ))}
                </Row>
            </Column>
            <Column gap={8} alignItems="flex-start">
                <Text typographyStyle="body-sm" color="contentSecondary">
                    <Translation id="TR_NS_ACCOUNT_COLOUR" />
                </Text>
                <Row gap={8} flexWrap="wrap">
                    {MULTICHAIN_ACCOUNT_COLOURS.map(option => (
                        <Choice
                            key={option}
                            type="button"
                            aria-label={option}
                            aria-pressed={option === colour}
                            $isSelected={option === colour}
                            onClick={() => onColourChange(option)}
                        >
                            <Swatch $colour={option} />
                        </Choice>
                    ))}
                </Row>
            </Column>
        </Column>
    );
};
