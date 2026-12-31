import { type WrappedNativeFlowType } from '@suite-common/wallet-core';

export const getWrappedNativeMaxInteractionElement = (flowType: WrappedNativeFlowType) =>
    flowType === 'wrap' ? 'wrap-max' : 'unwrap-max';
