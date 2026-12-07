"use client";

import { Input as AntInput, type InputProps as AntInputProps } from "antd";
import { cn } from "@/lib/utils";

function getSize(className?: string) {
  if (className?.match(/\bh-[67]\b/)) return "small";
  if (className?.match(/\bh-(9|10)\b/)) return "large";
  return "middle";
}

export function Input({ className, onWheel, type, ...props }: AntInputProps) {
  return (
    <AntInput
      {...props}
      type={type}
      className={cn("w-full", className)}
      size={getSize(className)}
      onWheel={(event) => {
        const input = event.currentTarget;
        if (type === "number" && event.deltaY !== 0 && input === input.ownerDocument.activeElement) {
          input.blur();
        }
        onWheel?.(event);
      }}
    />
  );
}

export const TextArea = AntInput.TextArea;
