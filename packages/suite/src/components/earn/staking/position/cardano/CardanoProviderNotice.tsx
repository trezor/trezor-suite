import { AssetSymbol } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import { Banner, type BannerIntent } from '@trezor/components';
import { HELP_CENTER_ADA_STAKING_UPDATE_PROVIDER } from '@trezor/urls';

import { type CardanoProviderUpdateKind } from './useCardanoProviderUpdate';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

type ProviderNotice = {
    intent: BannerIntent;
    titleId: TranslationKey;
    textId: TranslationKey;
};

// A delegation that earns nothing warns; one with an outside pool earns, so it only informs.
const PROVIDER_NOTICES: Record<CardanoProviderUpdateKind, ProviderNotice> = {
    'outdated-provider': {
        intent: 'warning',
        titleId: 'TR_EARN_STAKING_DETAIL_NOT_EARNING_TITLE',
        textId: 'TR_EARN_STAKING_DETAIL_OUTDATED_PROVIDER_TEXT',
    },
    'no-stake-pool': {
        intent: 'warning',
        titleId: 'TR_EARN_STAKING_DETAIL_NOT_EARNING_TITLE',
        textId: 'TR_EARN_STAKING_DETAIL_NO_STAKE_POOL_TEXT',
    },
    'external-provider': {
        intent: 'info',
        titleId: 'TR_EARN_STAKING_DETAIL_EXTERNAL_PROVIDER_TITLE',
        textId: 'TR_EARN_STAKING_DETAIL_EXTERNAL_PROVIDER_TEXT',
    },
};

type CardanoProviderNoticeProps = {
    kind: CardanoProviderUpdateKind;
};

// Why the balance card offers to change the provider, between the balance and its buttons.
export const CardanoProviderNotice = ({ kind }: CardanoProviderNoticeProps) => {
    const { account } = useStakingPositionDetail();

    const { intent, titleId, textId } = PROVIDER_NOTICES[kind];

    return (
        <Banner
            icon
            intent={intent}
            data-testid="@earn/staking-position/provider-notice"
            title={<Translation id={titleId} />}
            description={
                <Translation
                    id={textId}
                    values={{ displaySymbol: <AssetSymbol networkSymbol={account.symbol} /> }}
                />
            }
            rightContent={
                kind === 'outdated-provider' && (
                    <Banner.Button
                        href={HELP_CENTER_ADA_STAKING_UPDATE_PROVIDER}
                        data-testid="@earn/staking-position/provider-notice/learn-more"
                    >
                        <Translation id="TR_LEARN_MORE" />
                    </Banner.Button>
                )
            }
        />
    );
};
