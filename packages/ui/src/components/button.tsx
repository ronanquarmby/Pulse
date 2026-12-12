import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

import { cx } from "../cx";

type Variant = "primary" | "secondary" | "tertiary" | "destructive";

type Common = {
  variant?: Variant;
  children: ReactNode;
  className?: string;
};

type ButtonAsButton = Common &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    href?: undefined;
  };

type ButtonAsLink = Common &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children" | "href"> & {
    href: string;
    disabled?: boolean;
  };

export function Button({
  variant = "primary",
  className,
  children,
  href,
  ...rest
}: ButtonAsButton | ButtonAsLink) {
  const classes = cx("pulse-button", `pulse-button-${variant}`, className);

  if (href !== undefined) {
    const { disabled, ...linkProps } = rest as Omit<ButtonAsLink, keyof Common | "href">;
    if (disabled) {
      return (
        <a aria-disabled="true" className={classes} tabIndex={-1}>
          {children}
        </a>
      );
    }
    return (
      <a className={classes} href={href} {...linkProps}>
        {children}
      </a>
    );
  }

  const buttonProps = rest as Omit<ButtonAsButton, keyof Common>;
  return (
    <button className={classes} type={buttonProps.type ?? "button"} {...buttonProps}>
      {children}
    </button>
  );
}
