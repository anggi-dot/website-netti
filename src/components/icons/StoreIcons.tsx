"use client";

import React from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Baby,
  CaretDown,
  Check,
  CheckCircle,
  ClockCountdown,
  Coin,
  DotsSixVertical,
  Funnel,
  Gift,
  Heart,
  House,
  IconContext,
  Lightning,
  List,
  MagnifyingGlass,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkle,
  SquaresFour,
  Storefront,
  Tag,
  Trash,
  Truck,
  User,
  X,
} from "@phosphor-icons/react";

/**
 * Root IconContext provider following phosphor-icons/react pattern
 * with clean shadcn-style SVG alignment defaults.
 */
export function StoreIconProvider({ children }: { children: React.ReactNode }) {
  return (
    <IconContext.Provider
      value={{
        size: 18,
        weight: "regular",
        mirrored: false,
      }}
    >
      {children}
    </IconContext.Provider>
  );
}

/**
 * Standardized 56x56 (w-14 h-14) rounded-2xl #FFF0F6 container
 * for 28px duotone #F74D8B icons in Category Grid & Service Strip.
 */
export function StoreIconTile({ children }: { children: React.ReactNode }) {
  return (
    <span className="store-icon-tile" aria-hidden="true">
      {children}
    </span>
  );
}

/**
 * Centralized icon registry for Baby Shop by Netti storefront.
 * All pages and components should import icons from here to guarantee consistency.
 */
export const StoreIcons = {
  Search: MagnifyingGlass,
  Cart: ShoppingBag,
  Home: House,
  Categories: SquaresFour,
  Brand: Tag,
  Bundle: Gift,
  New: Sparkle,
  Track: Truck,
  Pickup: Storefront,
  Instant: Lightning,
  Verified: ShieldCheck,
  Wishlist: Heart,
  Account: User,
  Points: Coin,
  Menu: List,
  ChevronDown: CaretDown,
  DragHandle: DotsSixVertical,
  ArrowUp,
  ArrowDown,
  CheckCircle,
  Check,
  Baby,
  Package,
  ArrowRight,
  ArrowLeft,
  Filter: Funnel,
  Sliders: SlidersHorizontal,
  Plus,
  Minus,
  Trash,
  Close: X,
  Clock: ClockCountdown,
} as const;

export {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Baby,
  CaretDown,
  Check,
  CheckCircle,
  ClockCountdown,
  Coin,
  DotsSixVertical,
  Funnel,
  Gift,
  Heart,
  House,
  Lightning,
  List,
  MagnifyingGlass,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkle,
  SquaresFour,
  Storefront,
  Tag,
  Trash,
  Truck,
  User,
  X,
};
