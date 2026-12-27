import { type KeyboardEvent, type ReactNode, useId } from 'react';

import styled from 'styled-components';

import { Column, Text } from '@trezor/components';

const Choices = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
`;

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

const NEXT_KEYS = ['ArrowRight', 'ArrowDown'];
const PREVIOUS_KEYS = ['ArrowLeft', 'ArrowUp'];

type AppearanceChoiceGroupProps<T extends string> = {
    label: ReactNode;
    options: readonly T[];
    value: string;
    getOptionLabel: (option: T) => string;
    renderOption: (option: T) => ReactNode;
    onChange: (option: T) => void;
    'data-testid'?: string;
};

/**
 * One choice out of a few, shown as tiles. It behaves as a radio group: Tab reaches the chosen
 * tile, and the arrow keys move the choice, as they do for native radio buttons.
 */
export const AppearanceChoiceGroup = <T extends string>({
    label,
    options,
    value,
    getOptionLabel,
    renderOption,
    onChange,
    'data-testid': dataTest,
}: AppearanceChoiceGroupProps<T>) => {
    const labelId = useId();
    const selectedIndex = options.findIndex(option => option === value);
    // Without a chosen tile the first one takes Tab, or the group could not be reached at all.
    const tabStopIndex = Math.max(selectedIndex, 0);

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const step =
            Number(NEXT_KEYS.includes(event.key)) - Number(PREVIOUS_KEYS.includes(event.key));

        if (step === 0) {
            return;
        }

        event.preventDefault();

        const nextIndex = (tabStopIndex + step + options.length) % options.length;
        const nextOption = options[nextIndex];
        const nextTile = event.currentTarget.querySelectorAll('[role="radio"]')[nextIndex];

        if (nextOption !== undefined) {
            onChange(nextOption);
        }

        if (nextTile instanceof HTMLElement) {
            nextTile.focus();
        }
    };

    return (
        <Column gap={8} alignItems="flex-start">
            <Text typographyStyle="body-sm" color="contentSecondary">
                <span id={labelId}>{label}</span>
            </Text>
            <Choices
                role="radiogroup"
                aria-labelledby={labelId}
                onKeyDown={handleKeyDown}
                data-testid={dataTest}
            >
                {options.map((option, index) => (
                    <Choice
                        key={option}
                        type="button"
                        role="radio"
                        aria-label={getOptionLabel(option)}
                        aria-checked={option === value}
                        tabIndex={index === tabStopIndex ? 0 : -1}
                        $isSelected={option === value}
                        onClick={() => onChange(option)}
                    >
                        {renderOption(option)}
                    </Choice>
                ))}
            </Choices>
        </Column>
    );
};
