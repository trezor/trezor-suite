import { prepareNativeStyle } from '@trezor/styles-native';

export const feeRowStyle = prepareNativeStyle(({ spacings }) => ({
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacings.sp8,
    rowGap: spacings.sp4,
}));

export const feeAmountStyle = prepareNativeStyle(() => ({
    flexGrow: 1,
    maxWidth: '100%',
    alignItems: 'flex-end',
}));
