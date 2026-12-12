import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cx } from "../cx";

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  label: string;
  children: ReactNode;
};

export function IconButton({ label, children, className, type, ...rest }: IconButtonProps) {
  return (
    <button aria-label={label} className={cx("pulse-icon-button", className)} type={type ?? "button"} {...rest}>
      {children}
    </button>
  );
}
