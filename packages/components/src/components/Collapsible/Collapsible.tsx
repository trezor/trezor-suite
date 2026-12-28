import { type ReactNode, useId, useState } from 'react';

import styled from 'styled-components';

import { type SpacingValue } from '@trezor/theme';

import { CollapsibleContent } from './CollapsibleContent';
import { CollapsibleContext } from './CollapsibleContext';
import { CollapsibleToggle } from './CollapsibleToggle';
import { CollapsibleToggleIcon } from './CollapsibleToggleIcon';

const Container = styled.div``;

export type CollapsibleProps = {
    children: ReactNode;
    contentId?: string;
    isOpen?: boolean;
    defaultIsOpen?: boolean;
    gap?: SpacingValue;
    'data-testid'?: string;
};

export const Collapsible = ({
    children,
    contentId,
    isOpen,
    gap = 0,
    defaultIsOpen = false,
    'data-testid': dataTest,
}: CollapsibleProps) => {
    const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(defaultIsOpen);
    const defaultContentId = useId();

    return (
        <CollapsibleContext.Provider
            value={{
                contentId: contentId ?? defaultContentId,
                isOpen: isOpen ?? uncontrolledIsOpen,
                toggle: setUncontrolledIsOpen,
                gap,
            }}
        >
            <Container
                data-component="Collapsible"
                data-testid={dataTest}
                aria-expanded={isOpen ?? uncontrolledIsOpen}
            >
                {children}
            </Container>
        </CollapsibleContext.Provider>
    );
};

Collapsible.Content = CollapsibleContent;
Collapsible.Toggle = CollapsibleToggle;
Collapsible.ToggleIcon = CollapsibleToggleIcon;
