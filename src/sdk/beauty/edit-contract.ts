export type EditorObjectKind =
  | 'panel'
  | 'button'
  | 'text'
  | 'icon'
  | 'shop-card'
  | 'art-card'
  | 'input'
  | 'nav'
  | 'page'
  | 'popup';

export interface EditObjectOptions {
  id: string;
  kind: EditorObjectKind;
  repeatKey?: string;
  seedId?: string;
  repeatLabel?: string;
  icon?: string;
  editableText?: boolean;
  groupRoot?: boolean;
  action?: string;
}

export const EDIT_ATTRIBUTE_RULES = {
  editableSelector: '[data-edit-id]',
  repeatSelector: '[data-edit-id][data-edit-repeat-key]',
  groupRootSelector: '[data-edit-group-root]',
} as const;

export function editObject(options: EditObjectOptions) {
  if (import.meta.env.PROD) return {};
  return {
    'data-edit-id': options.id,
    'data-kind': options.kind,
    ...(options.repeatKey ? { 'data-edit-repeat-key': options.repeatKey } : {}),
    ...(options.seedId ? { 'data-edit-seed-id': options.seedId } : {}),
    ...(options.repeatLabel ? { 'data-edit-repeat-label': options.repeatLabel } : {}),
    ...(options.icon ? { 'data-icon': options.icon } : {}),
    ...(options.action ? { 'data-edit-action': options.action } : {}),
    ...(options.groupRoot ? { 'data-edit-group-root': 'true' } : {}),
    ...(options.editableText ? { 'data-edit-text': 'true' } : {}),
  };
}

export function repeatEditObject(
  options: Omit<EditObjectOptions, 'repeatKey' | 'seedId'> & {
    repeatKey: string;
    seedId?: string;
  },
) {
  return editObject({
    ...options,
    seedId: options.seedId || `${options.repeatKey}.seed`,
  });
}

export function editIcon(
  id: string,
  icon: string,
  repeatKey?: string,
) {
  return repeatKey
    ? repeatEditObject({ id, kind: 'icon', icon, repeatKey })
    : editObject({ id, kind: 'icon', icon });
}
