/** New players see the intro first. The heavy work of building the game waits behind this gate, so the menu and the intro stay smooth. */
export let open = () => {};
export const opened = new Promise<void>((r) => (open = r));
