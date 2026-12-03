// Shared floating geometry (CSS pixels). Submenus anchor to an inset item,
// so include the parent's 4px padding and 1px border to leave a true 4px gap.
export const floatingLayout = {
  triggerGap: 4,
  submenuOffset: 4 + 4 + 1,
  collisionPadding: 6,
} as const;
