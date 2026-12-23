// The "How to play" tag. Esc and the close button shut a <dialog> by themselves.
const card = document.querySelector<HTMLDialogElement>("#card")!;
document.querySelector<HTMLButtonElement>("#howto")!.onclick = () => card.showModal();
