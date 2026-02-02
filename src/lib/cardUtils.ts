// finance-frontend/src/lib/cardUtils.ts
import type { CardSize, InfoLevel } from "../types/dashboard";

/**
 * Automatically determine info level based on card size
 * Larger cards show more information
 */
export function getInfoLevelForSize(size: CardSize): InfoLevel {
  switch (size) {
    case "small":
      return "minimal";
    case "medium":
      return "standard";
    case "large":
      return "detailed";
    default:
      return "standard";
  }
}
