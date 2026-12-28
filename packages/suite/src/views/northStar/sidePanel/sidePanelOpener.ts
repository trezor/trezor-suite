// The element that opened the side panel, so focus can return to it when the panel closes. It is
// a DOM node, which is why it lives here and not in the store.
let opener: HTMLElement | null = null;

export const rememberSidePanelOpener = (element: Element | null) => {
    opener = element instanceof HTMLElement ? element : null;
};

export const restoreFocusToSidePanelOpener = () => {
    if (opener?.isConnected) {
        opener.focus({ preventScroll: true });
    }

    opener = null;
};
