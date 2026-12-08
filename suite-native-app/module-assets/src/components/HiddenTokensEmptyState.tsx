import { Card, PictogramTitleHeader } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

export const HiddenTokensEmptyState = () => (
    <Card>
        <PictogramTitleHeader
            variant="info"
            icon="coins"
            title={
                <Translation id="moduleAccountManagement.accountOverviewScreen.hiddenTokensSection.emptyTitle" />
            }
        />
    </Card>
);
