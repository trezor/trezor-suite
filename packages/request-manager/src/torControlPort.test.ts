import { TorControlPort } from './torControlPort';

const createTorControlPort = () => {
    const torControlPort = new TorControlPort(
        { host: 'localhost', port: 9998, controlPort: 9999, torDataDir: '/does-not-exist' },
        () => {},
    );
    jest.spyOn(torControlPort.socket, 'connect').mockReturnThis();
    const write = jest.spyOn(torControlPort, 'write').mockReturnValue(true);

    return { torControlPort, write };
};

describe('TorControlPort', () => {
    it('closes the socket without authenticating when the cookie cannot be read', async () => {
        const { torControlPort, write } = createTorControlPort();

        const connection = torControlPort.connect();
        torControlPort.socket.emit(
            'data',
            Buffer.from('250 AUTHCHALLENGE SERVERHASH=AA SERVERNONCE=BB\r\n'),
        );

        await expect(connection).rejects.toThrow('control_auth_cookie cannot be read');
        expect(write).not.toHaveBeenCalled();
        expect(torControlPort.isSocketConnected).toBe(false);
        expect(torControlPort.socket.destroyed).toBe(true);
    });
});
