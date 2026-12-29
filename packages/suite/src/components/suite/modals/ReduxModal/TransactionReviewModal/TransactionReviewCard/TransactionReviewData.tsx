import { useState } from 'react';

import styled, { css } from 'styled-components';

import { Translation } from '@suite/intl';
import { Box, Row, TextButton } from '@trezor/components';
import { CaretDownIcon, CaretUpIcon } from '@trezor/icons';
import { type Color } from '@trezor/theme';

import { useTransactionReviewCard } from './TransactionReviewCardContext';

const DataWrapper = styled.p<{ $isExpanded: boolean; $fadeColor: Color }>`
    word-break: break-all;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0;
    cursor: pointer;
    position: relative;

    ${({ $isExpanded, $fadeColor, theme }) =>
        !$isExpanded &&
        css`
            max-height: 100px;
            overflow: hidden;
            text-overflow: ellipsis;

            /* Bottom shadow */
            &::after {
                content: '';
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                height: 40px;
                background: linear-gradient(
                    to bottom,
                    rgb(0 0 0 / 0%) 0%,
                    ${theme[$fadeColor]} 100%
                );
                pointer-events: none;
            }
        `}
`;

const MAX_COLLAPSED_DATA_LENGTH = 400;

type TransactionReviewDataProps = {
    value: string;
};

/** Text shown character for character as the device shows it, collapsed when it is long. */
export const TransactionReviewData = ({ value }: TransactionReviewDataProps) => {
    const { state } = useTransactionReviewCard();
    const [isExpanded, setIsExpanded] = useState(false);
    const fadeColor = state === 'confirmed' ? 'elementFillNeutralSofter' : 'surfaceFillRaised';

    if (value.length <= MAX_COLLAPSED_DATA_LENGTH) {
        return (
            <DataWrapper $isExpanded $fadeColor={fadeColor}>
                {value}
            </DataWrapper>
        );
    }

    return (
        <Box>
            <DataWrapper
                onClick={() => setIsExpanded(!isExpanded)}
                $isExpanded={isExpanded}
                $fadeColor={fadeColor}
            >
                {isExpanded ? value : value.slice(0, MAX_COLLAPSED_DATA_LENGTH)}
            </DataWrapper>
            <Row justifyContent="center">
                <TextButton
                    intent="neutral"
                    iconLeft={isExpanded ? CaretUpIcon : CaretDownIcon}
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    <Translation id={isExpanded ? 'TR_SHOW_LESS' : 'TR_SHOW_MORE'} />
                </TextButton>
            </Row>
        </Box>
    );
};
