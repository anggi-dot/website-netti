"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { StoreIcons } from "./icons/StoreIcons";

export function AnimatedEmptyState({
  icon = "cart",
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: {
  icon?: "cart" | "search" | "package";
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  const IconComp =
    icon === "search"
      ? StoreIcons.Search
      : icon === "package"
        ? StoreIcons.Package
        : StoreIcons.Cart;

  return (
    <motion.div
      className="empty-state-box"
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        className="empty-state-icon"
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        aria-hidden="true"
      >
        <IconComp size={30} weight="duotone" color="#F74D8B" />
      </motion.div>
      <strong style={{ fontSize: "1rem", color: "#111827" }}>{title}</strong>
      <p className="footer-muted" style={{ maxWidth: "42ch", margin: 0 }}>
        {description}
      </p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          onClick={onAction}
          className="btn btn-cta"
          style={{ marginTop: 10 }}
        >
          <span>{actionLabel}</span>
          <StoreIcons.ArrowRight size={17} weight="bold" />
        </Link>
      )}
    </motion.div>
  );
}
