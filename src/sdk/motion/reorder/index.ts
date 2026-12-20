import { mountReorder as mountRuntimeReorder } from './reorder.mjs';
import './reorder.css';

export interface ReorderMeta {
  id: string;
  reason?: string;
  swaps?: Array<{ id: string; from: number; to: number }>;
}

export interface ReorderDragState {
  id: string;
  order: string[];
  cancelled?: boolean;
  changed?: boolean;
  reason?: string;
}

export interface ReorderConfig {
  ids?: string[];
  rowHeight: number;
  gap: number;
  overlap?: number;
  hysteresis?: number;
  stiffness?: number;
  damping?: number;
  mass?: number;
  dragScale?: number;
  edge?: number;
  maxScrollSpeed?: number;
  scroller?: Element | null;
  itemSelector?: string;
  handleSelector?: string;
  longPressDelay?: number;
  allowLongPress?: boolean;
  longPressSelector?: string;
  onDragStart?: (state: ReorderDragState) => void;
  onPreview?: (ids: string[], meta: ReorderMeta) => void;
  onCommit: (ids: string[], meta: ReorderMeta) => void;
  onDragEnd?: (state: ReorderDragState) => void;
}

export interface ReorderController {
  sync: (ids?: string[]) => void;
  getOrder: () => string[];
  getCommittedOrder: () => string[];
  cancel: () => void;
  destroy: () => void;
}

export const mountReorder = (list: HTMLElement, config: ReorderConfig) =>
  mountRuntimeReorder(list, config) as ReorderController;

