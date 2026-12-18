import { Button, Column, H4, Paragraph, Row } from '@trezor/components';
import { ArrowRightIcon } from '@trezor/icons';

import { type SamplePageLink } from './useSamplePageLinks';

type SamplePageLinkRowProps = {
    link: SamplePageLink;
};

export const SamplePageLinkRow = ({ link }: SamplePageLinkRowProps) => (
    <Row gap={16} justifyContent="space-between" alignItems="center">
        <Column gap={2} flex="1">
            <H4>{link.title}</H4>
            <Paragraph intent="neutral" priority="secondary" typographyStyle="body-sm">
                {link.unavailableReason ?? link.description}
            </Paragraph>
        </Column>
        <Button
            size="small"
            priority="secondary"
            iconRight={ArrowRightIcon}
            isDisabled={link.unavailableReason !== undefined}
            onClick={link.onOpen}
            data-testid={`@prototype/sample-page/${link.id}`}
        >
            Open
        </Button>
    </Row>
);
