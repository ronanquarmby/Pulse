export function isDesignCatalogueEnabled(source: {
  NODE_ENV?: string;
  PULSE_DESIGN_CATALOGUE?: string;
}): boolean {
  if (source.NODE_ENV !== "production") {
    return true;
  }
  return source.PULSE_DESIGN_CATALOGUE === "1";
}
