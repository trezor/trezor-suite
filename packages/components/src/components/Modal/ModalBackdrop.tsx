import { type ReactNode, useContext } from 'react';
import { createPortal } from 'react-dom';
import FocusLock from 'react-focus-lock';

import styled, { css } from 'styled-components';

import { type ZIndexValues, zIndices } from '@trezor/theme';

import { ModalHiddenContext } from './ModalContext';
import { useModalTarget } from './ModalProvider';
import { type ModalAlignment } from './types';
import { mapAlignmentToAlignItems, mapAlignmentToJustifyContent } from './utils';
import { type Padding } from '../../utils/frameProps';
import { Box } from '../Box/Box';
import { Column } from '../Flex/Flex';

export type ModalBackdropProps = {
    onClick?: () => void;
    children?: ReactNode;
    alignment?: ModalAlignment;
    padding?: Padding;
    zIndex?: ZIndexValues;
    opaque?: boolean;
    isContentScrollable?: boolean;
    'data-testid'?: string;
};

const Backdrop = styled.div<{ $opaque?: boolean }>`
    ${({ $opaque, theme }) =>
        $opaque
            ? css`
                  background: ${theme.surfaceFillSunken};
              `
            : css`
                  backdrop-filter: blur(16px);
                  background: ${theme.surfaceFillModalUnderlay};
              `}
    height: 100%;
`;

const InnerWrapper = styled.div`
    display: contents;
`;

export const ModalBackdrop = ({
    onClick,
    children,
    alignment = { x: 'center', y: 'center' },
    padding = 8,
    zIndex = zIndices.modal,
    opaque = false,
    isContentScrollable = false,
    'data-testid': dataTest,
}: ModalBackdropProps) => {
    const isHidden = useContext(ModalHiddenContext);
    const modalTarget = useModalTarget();

    const backdrop = (
        // eslint-disable-next-line jsx-a11y/no-autofocus
        <FocusLock autoFocus={false} disabled={isHidden} lockProps={{ hidden: isHidden }}>
            <Box position={{ type: 'absolute', inset: 0 }} zIndex={zIndex}>
                <Backdrop
                    onMouseDown={onClick}
                    $opaque={opaque}
                    data-component="ModalBackdrop"
                    data-testid={dataTest}
                >
                    <Box padding={padding} height="100%">
                        <Column
                            alignItems={mapAlignmentToAlignItems(alignment)}
                            justifyContent={mapAlignmentToJustifyContent(alignment)}
                            gap={16}
                            height="100%"
                            overflow={isContentScrollable ? 'hidden auto' : undefined}
                        >
                            <InnerWrapper onMouseDown={e => e.stopPropagation()}>
                                {children}
                            </InnerWrapper>
                        </Column>
                    </Box>
                </Backdrop>
            </Box>
        </FocusLock>
    );

    return modalTarget ? createPortal(backdrop, modalTarget) : backdrop;
};
