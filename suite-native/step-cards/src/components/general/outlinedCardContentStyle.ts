import { prepareNativeStyle } from '@trezor/styles-native';

export const outlinedCardContentStyle = prepareNativeStyle(utils => ({
    paddingHorizontal: utils.spacings.sp16,
    paddingVertical: utils.spacings.sp12,
}));
