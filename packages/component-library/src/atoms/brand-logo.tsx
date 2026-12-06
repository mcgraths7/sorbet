import { cx } from "../core/index.ts";

import type { ComponentPropsWithRef } from "react";

export interface BrandLogoProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /**
   * The brand's name. Omit it to show the loaded theme's `--sb-brand-name`,
   * so the same markup follows whichever preset is loaded. Pass it when the
   * name must be real text in the DOM (selectable, translatable, indexed).
   */
  name?: string;
  size?: "sm" | "md" | "lg" | "xl";
  /**
   * Show only the mark. It then needs an accessible name, so `name` is
   * required with it and becomes the label.
   */
  markOnly?: boolean;
}

/**
 * The loaded theme's logo: its generated (or supplied) mark painted in
 * primary, beside its name. Presets declare a brand in presets.ts; see
 * brand.ts in @sorbet/design-system.
 */
export function BrandLogo({ name, size = "md", markOnly, className, ...rest }: BrandLogoProps) {
  const cls = cx("sb-brand-logo", size !== "md" && `sb-brand-logo--${size}`, className);
  if (markOnly) {
    return (
      <span role="img" aria-label={name} className={cls} {...rest}>
        <span className="sb-brand-logo__mark" />
      </span>
    );
  }
  return (
    <span className={cls} {...rest}>
      <span className="sb-brand-logo__mark" aria-hidden="true" />
      <span className="sb-brand-logo__name">{name}</span>
    </span>
  );
}
