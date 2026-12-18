import { Banner, Column, Grid, List, Paragraph, Text } from '@trezor/components';
import { PageHeader, useLayout } from '@trezor/suite';

import { ButtonExamples } from './ButtonExamples';
import { SamplePageLinks } from './SamplePageLinks';

// PROTOTYPE: compares the production buttons with the proposed ones. Reachable by URL for anyone;
// the sidebar item that leads here shows only in debug mode.
export const ButtonPrototypePage = () => {
    useLayout('Button prototype', <PageHeader />);

    return (
        <Column gap={24} alignItems="stretch" data-testid="@prototype/button-prototype-page">
            <Banner
                intent="info"
                title="Prototype: new button design"
                description={
                    <Column gap={8} alignItems="stretch">
                        <Paragraph typographyStyle="body-sm">
                            This build lets you compare two button designs anywhere in Suite.
                        </Paragraph>
                        <List bulletGap={4} gap={4}>
                            <List.Item>
                                <Text typographyStyle="body-sm">
                                    Every button is at least 150px wide.
                                </Text>
                            </List.Item>
                            <List.Item>
                                <Text typographyStyle="body-sm">
                                    The brand (green) intent is replaced with explore (violet) on
                                    buttons, icon buttons and text buttons.
                                </Text>
                            </List.Item>
                            <List.Item>
                                <Text typographyStyle="body-sm">
                                    Switch versions with the Current / New switch at the top of the
                                    window or Alt+Shift+B, then walk through any flow. Add
                                    ?buttonVariant=current or ?buttonVariant=new to a link to open
                                    it in that version.
                                </Text>
                            </List.Item>
                        </List>
                    </Column>
                }
            />

            <SamplePageLinks />

            <Grid columns="repeat(auto-fit, minmax(360px, 1fr))" gap={16}>
                <ButtonExamples variant="current" />
                <ButtonExamples variant="new" />
            </Grid>
        </Column>
    );
};
