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
  anchor: HTMLElement | null;
  actions: MenuAction[];
  onClose: () => void;
}

/** A payment row's less frequent actions, one menu item each. */
export default function PaymentMoreMenu({ anchor, actions, onClose }: PaymentMoreMenuProps) {
  return (
    <Menu anchorEl={anchor} open={!!anchor} onClose={onClose}>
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
