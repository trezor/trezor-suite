/*
 * On the start of the app, the index.html file is without div with id="app" to which React app should be rendered.
 * This div is added thanks to browser detection plugin in case that a user uses supported browser.
 * After the div is added, MutationObserver detects the change and adds React app to the DOM.
 */

import { readStorageEarly } from '@trezor/suite/storage-early-read';

const observer = new MutationObserver(() => {
    const appElement = document.getElementById('app');
    if (appElement) {
        observer.disconnect();

        // Runs while the app chunks download, so the app finds its state already read.
        const earlyStorageRead = readStorageEarly();

        import(/* webpackChunkName: "app" */ './createSuiteWebCompositionRoot')
            .then(({ createSuiteWebCompositionRoot }) => {
                const { app } = createSuiteWebCompositionRoot({ earlyStorageRead });

                return app(appElement);
            })
            .catch(err => console.error(err)); // Fatal error
    }
});

observer.observe(document.body, {
    childList: true,
});
