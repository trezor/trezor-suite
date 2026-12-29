import { WSWrapper } from './wsWrapper';

class NativeWSWrapper extends WSWrapper {
    private _isCloseRequested = false;

    constructor(url: string, _protocols: any, _websocketOptions: any) {
        super(
            // React Native WebSocket is able to accept headers compared to the native browser `WebSocket`.
            // @ts-expect-error
            new WebSocket(url, ['wss'], {
                headers: {
                    'User-Agent': 'Trezor Suite Native',
                },
            }),
        );
    }

    protected override onOpen() {
        // RN Android ignores close() until the socket opens, so close it again here.
        if (this._isCloseRequested) {
            this._ws.close();

            return;
        }
        super.onOpen();
    }

    override close() {
        this._isCloseRequested = true;
        super.close();
    }
}

// eslint-disable-next-line import/no-default-export
export default NativeWSWrapper;
