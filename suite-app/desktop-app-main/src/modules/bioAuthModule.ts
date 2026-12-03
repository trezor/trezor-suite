import { ipcMain } from '../ipcMain';
import { type Dependencies } from './module';
import { type SystemBioAuth } from '../libs/system-bio-auth';

const PROMPT_REASON = 'Trezor Suite: validation BIO authentication to access the Suite UI';

type InitBioAuthModuleParams = {
    store: Dependencies['store'];
    logger: Dependencies['logger'];
    systemBioAuth: SystemBioAuth;
};

export const initBioAuthModule = ({ store, logger, systemBioAuth }: InitBioAuthModuleParams) => {
    const onLoad = () => {
        logger.info('bioAuth', `Loading. Enabled in store: ${store.getBioAuthSettings().enabled}`);

        ipcMain.handle('bio-auth/is-bio-auth-available', () => systemBioAuth.isAvailable());

        ipcMain.handle('bio-auth/set-bio-auth-settings', (_, params) => {
            store.setBioAuthSettings(params);
        });

        ipcMain.handle('bio-auth/get-bio-auth-settings', () => ({
            enabled: false,
            ...store.getBioAuthSettings(),
        }));

        ipcMain.handle('bio-auth/validate-bio-auth', (_, params) =>
            systemBioAuth.validate(params.message || PROMPT_REASON),
        );
    };

    const onQuit = () => {
        logger.info('bioAuth', 'Stopping (app quit)');
        systemBioAuth.dispose();
    };

    return { onLoad, onQuit };
};
