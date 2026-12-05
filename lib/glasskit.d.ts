declare module "@jungherz-de/glasskit/glasskit-droplet.js" {
  export function attachDroplets(root?: Document | HTMLElement | ShadowRoot): {
    update(): void;
    destroy(): void;
  }[];
}
