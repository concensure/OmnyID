declare module "libheif-js/libheif-wasm/libheif-bundle.mjs" {
  type HeifImage = { get_width(): number; get_height(): number; free(): void; display(data: {data: Uint8ClampedArray; width: number; height: number}, done: (data: {data: Uint8ClampedArray; width: number; height: number} | null) => void): void };
  export default function createModule(): Promise<{HeifDecoder: new () => {decode(bytes: Uint8Array): HeifImage[]}}>;
}
