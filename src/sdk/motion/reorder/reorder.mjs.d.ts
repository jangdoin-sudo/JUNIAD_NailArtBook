export interface RuntimeReorderController {
  sync: (ids?: string[]) => void;
  getOrder: () => string[];
  getCommittedOrder: () => string[];
  cancel: () => void;
  destroy: () => void;
}

export const REORDER_PRESET: Record<string, number>;
export function mountReorder(
  list: HTMLElement,
  config: Record<string, unknown>,
): RuntimeReorderController;
