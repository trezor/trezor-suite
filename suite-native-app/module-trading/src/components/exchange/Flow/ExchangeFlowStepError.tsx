import { BannerInline, type BannerInlineProps, Box } from '@suite-native/atoms';

export const ExchangeFlowStepError = ({ title }: Pick<BannerInlineProps, 'title'>) => (
    <Box paddingHorizontal="sp16" paddingBottom="sp16">
        <BannerInline title={title} intent="critical" />
    </Box>
);
