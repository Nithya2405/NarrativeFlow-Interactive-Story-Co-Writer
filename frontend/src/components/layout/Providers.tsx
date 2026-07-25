"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/auth";
import { useRouter, usePathname } from "next/navigation";

const PUBLIC_PATHS = ["/", "/auth"];

export function Providers({ children }: { children: React.ReactNode }) {
  const { accessToken, fetchMe } = useAuthStore();
  const router   = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const isPublic = PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p));
    if (!accessToken && !isPublic) {
      router.push("/auth");
    } else if (accessToken) {
      fetchMe().catch(() => {});
    }
  }, [accessToken, pathname]);

  return <>{children}</>;
}
