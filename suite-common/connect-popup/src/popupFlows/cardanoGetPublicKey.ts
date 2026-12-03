import { AddressConfirmationFlow } from './AddressConfirmationFlow';
import { describeCall, getCoinPermission, getPaths, getPublicKeyExportInfo } from '../methodInfo';

// Names a single account by its number, multiple ones by what is exported of them.
export class CardanoGetPublicKey extends AddressConfirmationFlow<'cardanoGetPublicKey'> {
    protected getMethodInfo = () => {
        const info = getPublicKeyExportInfo('Cardano', getPaths(this.payload));

        return describeCall(info, [getCoinPermission('ada', 'read_xpub')]);
    };
}
