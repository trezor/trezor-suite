// eslint-disable-next-line local-rules/no-package-deep-imports -- the package entry point causes an import cascade that fails while importing icons
import * as METADATA_LABELING from '@suite/metadata/src/metadataLabelingConstants';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../../support/fixtures';
import { MetadataProvider } from '../../../support/mocks/metadataMock';
import { createTestAnnotation } from '../../../support/reporters/annotations';

const providers = [
    {
        provider: MetadataProvider.GOOGLE,
        file: 'f7acc942eeb83921892a95085e409b3e6b5325db6400ae5d8de523a305291dca.mtdt',
    },
    {
        provider: MetadataProvider.DROPBOX,
        file: '/f7acc942eeb83921892a95085e409b3e6b5325db6400ae5d8de523a305291dca.mtdt',
    },
] as const;

test.describe('Account metadata', { tag: ['@webOnly', '@T3W1', '@T3T1', '@optional'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_all' } });

    providers.forEach(p => {
        test(
            `${p.provider} - watches files over time`,
            { annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
            async ({
                page,
                onboardingPage,
                sidebarBannersSection,
                metadataPage,
                metadataMock,
                settingsPage,
            }) => {
                await page.clock.install();
                await metadataMock.start(p.provider);
                await metadataMock.setFileContent(
                    p.file,
                    metadataMock.defaultFileContent,
                    metadataMock.defaultAesKey,
                );

                await onboardingPage.completeOnboarding();
                await settingsPage.changeNetworks({ enableNetworks: [asNetworkSymbol('btc')] });
                await metadataPage.enableLegacyLabeling(p.provider);
                await sidebarBannersSection.closeLegacyNotification();
                await page.getByTestId('@account-menu/btc/normal/0/label').click();
                await expect(page.getByTestId('@account-menu/btc/normal/0/label')).toHaveText(
                    'already existing label',
                );

                await metadataMock.setFileContent(
                    p.file,
                    {
                        ...metadataMock.defaultFileContent,
                        accountLabel: 'label from another window',
                    },
                    metadataMock.defaultAesKey,
                );

                await page.clock.fastForward(METADATA_LABELING.FETCH_INTERVAL);
                await expect(page.getByTestId('@account-menu/btc/normal/0/label')).toHaveText(
                    'label from another window',
                );
            },
        );
    });
});
