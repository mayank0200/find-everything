"use client";

import React from "react";
import * as Icons from "lucide-react";

export function CategoryIcon({
  name,
  className = "w-5 h-5",
}: {
  name: string;
  className?: string;
}) {
  const IconComp = (Icons as any)[name] || Icons.MapPin;
  return <IconComp className={className} strokeWidth={2} />;
}
