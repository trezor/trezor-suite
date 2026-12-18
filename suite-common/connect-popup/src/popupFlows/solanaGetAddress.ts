import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import { describeCall, getAddressExportInfo, getCoinPermission, getPaths } from '../methodInfo';

export class SolanaGetAddress extends AddressConfirmationFlow<'solanaGetAddress'> {
    protected getMethodInfo = () => {
        const paths = getPaths(this.payload);
        const permission = getCoinPermission('sol', 'read_address');
        const info = getAddressExportInfo('Solana', paths);

        return describeCall(info, [permission]);
    };
}
