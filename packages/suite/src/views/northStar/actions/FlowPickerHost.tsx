import { useSelector } from 'react-redux';

import { FlowPicker } from './FlowPicker';
import { useResolveFlowRequest } from './useResolveFlowRequest';
import { selectFlowRequest } from '../state/northStarSlice';

/** Mounted once in the layout, so every Receive and Send button shares one picker. */
export const FlowPickerHost = () => {
    const request = useSelector(selectFlowRequest);
    const isPickerNeeded = useResolveFlowRequest(request);

    if (request === null || !isPickerNeeded) {
        return null;
    }

    return (
        <FlowPicker
            key={`${request.kind}-${request.multichainAccountId}-${request.networkSymbol}-${request.contractAddress}`}
            request={request}
        />
    );
};
