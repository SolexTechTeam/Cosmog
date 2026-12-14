"use client";

import { Modal } from "antd";
import type { ReactNode } from "react";

interface DialogProps {
  children: ReactNode;
  compact?: boolean;
  description?: ReactNode;
  flushBody?: boolean;
  loading?: boolean;
  onClose: () => void;
  title: ReactNode;
  width?: number;
}

export function Dialog({ children, compact = false, description, flushBody = false, loading = false, onClose, title, width = 768 }: DialogProps) {
  const bodyHeight = compact ? "max-h-[calc(100dvh-180px)]" : "max-h-[calc(100dvh-200px)]";
  const bodyPadding = flushBody ? "px-0" : "px-[18px] sm:px-[22px]";

  return (
    <Modal
      centered
      classNames={{ body: `${bodyHeight} ${bodyPadding} overflow-y-auto pt-6 pb-5` }}
      closable={!loading}
      destroyOnHidden
      footer={null}
      keyboard={!loading}
      mask={{ closable: !loading }}
      onCancel={onClose}
      open
      title={title}
      width={width}
    >
      {description && <p className="mb-4 text-sm text-muted-foreground">{description}</p>}
      {children}
    </Modal>
  );
}
