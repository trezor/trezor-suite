import { type MouseEvent, type ReactNode } from 'react';

import styled from 'styled-components';

import { useCollapsible } from './CollapsibleContext';
import { commonFocusStyles } from '../../utils/utils';

const Button = styled.button`
    display: block;
    width: 100%;
    text-align: inherit;
    color: inherit;
    cursor: pointer;
    border-radius: inherit;

    &:disabled {
        cursor: default;
    }

    &:focus-visible {
        ${commonFocusStyles}
        outline-offset: -4px;
    }
`;

const Container = styled.div<{ $disabled?: boolean }>`
    display: contents;
    cursor: ${({ $disabled }) => ($disabled ? 'default' : 'pointer')};
`;

type CollapsibleToggleProps = {
    children: ReactNode;
    /** Use a native button when the children are not already interactive. */
    as?: 'button' | 'div';
    onClick?: () => void;
    'data-testid'?: string;
    disabled?: boolean;
};

export const CollapsibleToggle = ({
    children,
    as = 'div',
    onClick,
    'data-testid': dataTestId,
    disabled,
}: CollapsibleToggleProps) => {
    const { toggle, isOpen, contentId } = useCollapsible();

    const clickHandler = (e: MouseEvent<HTMLElement>) => {
        e.preventDefault();
        e.stopPropagation();

        (onClick ?? (() => toggle(!isOpen)))();
    };

    const sharedProps = {
        'aria-expanded': isOpen,
        'aria-controls': contentId,
        'data-component': 'CollapsibleToggle',
        'data-testid': dataTestId,
        onClick: clickHandler,
    };

    return as === 'button' ? (
        <Button type="button" disabled={disabled} {...sharedProps}>
            {children}
        </Button>
    ) : (
        <Container
            role="button"
            tabIndex={0}
            aria-disabled={disabled}
            $disabled={disabled}
            {...sharedProps}
        >
            {children}
        </Container>
    );
};
