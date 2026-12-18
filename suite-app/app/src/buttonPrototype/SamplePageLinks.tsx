import { Card, Column, Divider, H3, Paragraph } from '@trezor/components';

import { SamplePageLinkRow } from './SamplePageLinkRow';
import { useSamplePageLinks } from './useSamplePageLinks';

export const SamplePageLinks = () => {
    const links = useSamplePageLinks();

    return (
        <Card data-testid="@prototype/sample-pages">
            <Column gap={16} alignItems="stretch">
                <Column gap={4}>
                    <H3>Sample pages</H3>
                    <Paragraph intent="neutral" priority="secondary" typographyStyle="body-sm">
                        Jump straight to screens worth reviewing, then flip the switch at the top to
                        compare. Account and deposit links need a connected Trezor.
                    </Paragraph>
                </Column>
                {links.map((link, index) => (
                    <Column key={link.id} gap={16} alignItems="stretch">
                        {index > 0 && <Divider margin={0} />}
                        <SamplePageLinkRow link={link} />
                    </Column>
                ))}
            </Column>
        </Card>
    );
};
