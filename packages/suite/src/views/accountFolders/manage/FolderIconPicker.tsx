import styled from 'styled-components';

import { Translation, useTranslation } from '@suite/intl';
import { Column, Text } from '@trezor/components';
import { isArrayMember } from '@trezor/utils';

import { type FolderIconId, folderColors, folderEmojis } from '#src/types/wallet/accountFolders';

import { FolderIcon } from '../FolderIcon';

const choices = [...folderColors, ...folderEmojis];
const labels = {
    green: 'TR_FOLDER_GREEN',
    purple: 'TR_FOLDER_PURPLE',
    blue: 'TR_FOLDER_BLUE',
    gold: 'TR_FOLDER_GOLD',
} as const;

const Options = styled.div`
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 4px;
`;

const Choice = styled.button`
    display: grid;
    place-items: center;
    height: 36px;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 8px;
    cursor: pointer;

    &:hover {
        background: ${({ theme }) => theme.elementFillGhostHovered};
    }

    &[aria-pressed='true'] {
        border-color: ${({ theme }) => theme.contentBrand};
        background: ${({ theme }) => theme.elementFillBrandSoft};
    }
`;

type FolderIconPickerProps = {
    value: FolderIconId;
    onChange: (selection: FolderIconId) => void;
};

export const FolderIconPicker = ({ value, onChange }: FolderIconPickerProps) => {
    const { translationString } = useTranslation();

    return (
        <Column gap={8}>
            <Text typographyStyle="body-sm-strong">
                <Translation id="TR_FOLDER_ICON" />
            </Text>
            <Options role="group" aria-label={translationString('TR_FOLDER_ICON')}>
                {choices.map(icon => (
                    <Choice
                        key={icon}
                        type="button"
                        aria-label={
                            isArrayMember(icon, folderColors)
                                ? translationString(labels[icon])
                                : icon
                        }
                        aria-pressed={value === icon}
                        onClick={() => onChange(icon)}
                    >
                        <FolderIcon folder={{ icon }} size={20} />
                    </Choice>
                ))}
            </Options>
        </Column>
    );
};
