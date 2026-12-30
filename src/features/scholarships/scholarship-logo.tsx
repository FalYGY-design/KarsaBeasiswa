"use client";

import Image from "next/image";
import { useState } from "react";

export function ScholarshipLogo({
  logoUrl,
  organizerName,
  size = "card",
}: {
  logoUrl?: string;
  organizerName: string;
  size?: "card" | "detail";
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!logoUrl || failedUrl === logoUrl) {
    return null;
  }

  const dimension = size === "detail" ? 56 : 44;

  return (
    <span className={`scholarship-logo scholarship-logo-${size}`}>
      <Image
        alt={`Logo ${organizerName}`}
        height={dimension}
        onError={() => setFailedUrl(logoUrl)}
        referrerPolicy="no-referrer"
        src={logoUrl}
        unoptimized
        width={dimension}
      />
    </span>
  );
}
