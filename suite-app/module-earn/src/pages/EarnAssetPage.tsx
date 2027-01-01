import { useTranslation } from '@suite/intl';
import { EarnAssetOpportunities, PageHeader, useLayout } from '@trezor/suite';

export const EarnAssetPage = () => {
    const { translationString } = useTranslation();
    const pageHeader = <PageHeader />;

    useLayout(translationString('TR_EARN'), pageHeader);

    return <EarnAssetOpportunities />;
};
