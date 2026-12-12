import { ListItemIcon, Menu, MenuItem } from "@mui/material";
import type { LucideIcon } from "lucide-react";

export interface MenuAction {
  label: string;
  icon: LucideIcon;
  onClick?: () => void;
  href?: string;
  danger?: boolean;
}

interface PaymentMoreMenuProps {
  /** Base id shared with the button that opens the menu. */
  id: string;
  anchor: HTMLElement | null;
  actions: MenuAction[];
  onClose: () => void;
}

/** A payment row's less frequent actions, one menu item each. */
export default function PaymentMoreMenu({ id, anchor, actions, onClose }: PaymentMoreMenuProps) {
  return (
    <Menu
      id={`${id}-menu`}
      anchorEl={anchor}
      open={!!anchor}
      onClose={onClose}
      slotProps={{ list: { "aria-labelledby": `${id}-button` } }}
    >
      {actions.map((a) => (
        <MenuItem
          key={a.label}
          onClick={() => {
            onClose();
            a.onClick?.();
          }}
          {...(a.href ? { component: "a", href: a.href, target: "_blank", rel: "noopener" } : {})}
          sx={a.danger ? { color: "error.main" } : undefined}
        >
          <ListItemIcon sx={a.danger ? { color: "error.main" } : undefined}>
            <a.icon size={15} />
          </ListItemIcon>
          {a.label}
        </MenuItem>
      ))}
    </Menu>
  );
}
