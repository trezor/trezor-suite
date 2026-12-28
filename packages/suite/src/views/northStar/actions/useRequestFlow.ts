import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { type FlowRequest, northStarActions } from '../state/northStarSlice';

/** Starts Receive or Send; the picker in the layout asks for whatever the request leaves open. */
export const useRequestFlow = () => {
    const { dispatch } = useServices(injectDispatch);

    return (request: FlowRequest) => dispatch(northStarActions.requestFlow(request));
};
