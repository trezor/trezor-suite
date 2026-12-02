import { type ReactNode } from 'react';

import styled from 'styled-components';

import { Column, Icon, Paragraph, Row } from '@trezor/components';
import { LockFilledIcon } from '@trezor/icons';

import {
    Body,
    Columns,
    MainContent,
    PageWrapper,
    Wrapper,
} from '#src/components/suite/layouts/SuiteLayout/LayoutStructure';

const Container = styled.div`
    display: flex;
    border: 1px solid ${({ theme }) => theme.surfaceBorderRaised};
    gap: 4px;
    align-items: center;
    width: 334px;
    min-height: 212px;
    background: ${({ theme }) => theme.surfaceFillRaised};
    border-radius: 20px;
    flex-direction: column;
    justify-content: space-between;
    user-select: none;
    padding: 12px 4px;
`;

type LockScreenProps = {
    heading: ReactNode;
    description: ReactNode;
    /** The unlock button first, then any other action. */
    children: ReactNode;
};

export const LockCard = ({ heading, description, children }: LockScreenProps) => (
    <Container>
        <Icon as={LockFilledIcon} />
        <Paragraph align="center" typographyStyle="headline-sm">
            {heading}
        </Paragraph>
        <Paragraph align="center" typographyStyle="body-md">
            {description}
        </Paragraph>
        <Column width="100%" gap={8}>
            {children}
        </Column>
    </Container>
);

/** The lock card in the app layout, so it replaces the app content. */
export const LockScreen = (props: LockScreenProps) => (
    <Wrapper data-testid="@suite-layout">
        <PageWrapper>
            <Body data-testid="@suite-layout/body">
                <Columns>
                    <MainContent>
                        <Row height="100%" width="100%" alignItems="center" justifyContent="center">
                            <LockCard {...props} />
                        </Row>
                    </MainContent>
                </Columns>
            </Body>
        </PageWrapper>
    </Wrapper>
);
