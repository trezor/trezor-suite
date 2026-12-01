import { useSelector } from 'react-redux';

import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';
import { BannerInline, Box, DiscreetPlaceholder } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const alertStyle = prepareNativeStyle(utils => ({
    marginHorizontal: utils.spacings.sp16,
    marginBottom: utils.spacings.sp12,
}));

type EarnTronVotingAlertProps = {
    votesRemaining: string;
};

export const EarnTronVotingAlert = ({ votesRemaining }: EarnTronVotingAlertProps) => {
    const { applyStyle } = useNativeStyles();
    const isDiscreetMode = useSelector(selectIsDiscreteModeActive);

    return (
        <Box style={applyStyle(alertStyle)}>
            <BannerInline
                intent="info"
                title={
                    isDiscreetMode ? (
                        <Translation
                            id="earn.tron.votesLeftNoticeDiscreet"
                            values={{ count: <DiscreetPlaceholder color="contentInfo" /> }}
                        />
                    ) : (
                        <Translation
                            id="earn.tron.votesLeftNotice"
                            values={{ count: votesRemaining }}
                        />
                    )
                }
            />
        </Box>
    );
};
