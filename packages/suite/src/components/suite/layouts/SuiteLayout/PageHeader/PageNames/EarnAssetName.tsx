import { Translation, useTranslation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { IconButton, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretLeftIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useRoutedEarnAsset } from '#src/components/earn/dashboard/assets/useRoutedEarnAsset';

import { BasicName } from './BasicName';

export const EarnAssetName = () => {
    const { dispatch } = useServices(injectDispatch);
    const { translationString } = useTranslation();
    const { asset } = useRoutedEarnAsset();

    return (
        <Row alignItems="center" gap={16}>
            <IconButton
                icon={CaretLeftIcon}
                intent="neutral"
                priority="tertiary"
                size="large"
                onClick={() => dispatch(gotoThunk({ routeName: 'suite-earn' }))}
                data-testid="@earn/asset/back"
                aria-label={translationString('TR_BACK')}
                tooltip={{ content: <Translation id="TR_BACK" /> }}
            />

            <BasicName>{asset ? asset.name : <Translation id="TR_EARN" />}</BasicName>
        </Row>
    );
};
