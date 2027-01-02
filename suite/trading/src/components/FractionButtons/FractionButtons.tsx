import styled from 'styled-components';

import { Translation } from '@suite/intl';
import { Row, TextButton } from '@trezor/components';

import { FORM_SECTION_COMPONENT } from '../FormSection/FormSection';

const Container = styled.div`
    opacity: 0;
    transition: opacity 0.15s ease-in-out;

    [data-component='${FORM_SECTION_COMPONENT}']:hover &,
    &:focus-within {
        opacity: 1;
    }
`;

const FRACTION_BUTTONS = [
    { id: '25%', translationId: 'TR_FRACTION_BUTTONS_25_PERCENT' },
    { id: '50%', translationId: 'TR_FRACTION_BUTTONS_50_PERCENT' },
    { id: 'max', translationId: 'TR_FRACTION_BUTTONS_MAX' },
] as const;

type FractionButton = (typeof FRACTION_BUTTONS)[number]['id'];

type FractionButtonsProps = {
    isBalanceZero: boolean;
    onSelect: (button: FractionButton) => void;
};

export const FractionButtons = ({ isBalanceZero, onSelect }: FractionButtonsProps) => (
    <Container>
        <Row gap={12} data-testid="@trading/form/fraction-buttons">
            {FRACTION_BUTTONS.map(({ id, translationId }) => (
                <TextButton
                    key={id}
                    intent="brand"
                    size="small"
                    isUnderlined
                    isDisabled={id !== 'max' && isBalanceZero}
                    onClick={() => onSelect(id)}
                >
                    <Translation id={translationId} />
                </TextButton>
            ))}
        </Row>
    </Container>
);
