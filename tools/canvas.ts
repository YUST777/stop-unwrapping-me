/** Outside a browser there is no canvas. Shapes do not need the pictures, so this one draws nothing. */
const nothing: any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === "data" ? new Uint8ClampedArray(4) : nothing), set: () => true, apply: () => nothing });
(globalThis as any).document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => nothing, toDataURL: () => "" }), createElementNS: () => ({ style: {} }) };
export {};
