"use client";

import { Tooltip as AntTooltip, type TooltipProps as AntTooltipProps } from "antd";
import type { ReactNode } from "react";

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  trigger?: AntTooltipProps["trigger"];
}

export function Tooltip({ content, children, side = "top", trigger }: TooltipProps) {
  return (
    <AntTooltip placement={side} title={content} trigger={trigger}>
      <span className="inline-flex">{children}</span>
    </AntTooltip>
  );
}
