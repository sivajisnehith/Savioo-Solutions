export function find(selector: string, scope: ParentNode = document) {
  const element = scope.querySelector<HTMLElement>(selector);
  if (!element) throw new Error("Missing landing element " + selector);
  return element;
}
export function all(selector: string, scope: ParentNode = document) {
  return [...scope.querySelectorAll<HTMLElement>(selector)];
}
export function canvasFor(selector: string, scope: ParentNode = document) {
  const canvas = find(selector, scope);
  if (!(canvas instanceof HTMLCanvasElement))
    throw new Error("Missing canvas " + selector);
  return canvas;
}
export function item<T>(list: readonly T[], index: number) {
  const value = list.at(index);
  if (value === undefined) throw new RangeError("Missing item at " + index);
  return value;
}
