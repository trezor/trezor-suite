import { BannerInline, Box } from '@suite-native/atoms';
import { DiscreetTranslation } from '@suite-native/formatters';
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

    return (
        <Box style={applyStyle(alertStyle)}>
            <BannerInline
                intent="info"
                title={
                    <DiscreetTranslation
                        id="earn.tron.votesLeftNotice"
                        values={{ count: votesRemaining }}
                        variant="body-sm"
                        color="contentInfo"
                    />
                }
            />
        </Box>
    );
};
