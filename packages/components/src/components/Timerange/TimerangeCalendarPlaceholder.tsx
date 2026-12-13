import { type ReactNode } from 'react';

import type { Locale } from 'date-fns';
import styled from 'styled-components';

import { getCalendarHeight } from './utils';

const Placeholder = styled.div<{ $height: number }>`
    display: flex;
    align-items: center;
    justify-content: center;
    height: ${({ $height }) => $height}px;
`;

export type TimerangeCalendarPlaceholderProps = {
    startDate: Date | null;
    locale?: Locale;
    children?: ReactNode;
};

export const TimerangeCalendarPlaceholder = ({
    startDate,
    locale,
    children,
}: TimerangeCalendarPlaceholderProps) => (
    <Placeholder $height={getCalendarHeight(startDate, locale)}>{children}</Placeholder>
);
