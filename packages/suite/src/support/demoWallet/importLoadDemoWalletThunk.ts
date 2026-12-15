/**
 * Loads the demo wallet as a separate chunk, which keeps its transactions out of the boot bundle.
 */
export const importLoadDemoWalletThunk = async () => {
    const { loadDemoWalletThunk } = await import(
        /* webpackChunkName: "demo-wallet" */ './loadDemoWalletThunk'
    );

    return loadDemoWalletThunk;
};
