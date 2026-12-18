import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import { describeCall, getAddressExportInfo, getCoinPermission, getPaths } from '../methodInfo';

export class RippleGetAddress extends AddressConfirmationFlow<'rippleGetAddress'> {
    protected getMethodInfo = () => {
        const paths = getPaths(this.payload);
        const permission = getCoinPermission('xrp', 'read_address');
        const info = getAddressExportInfo('Ripple', paths);

        return describeCall(info, [permission]);
    };
}
