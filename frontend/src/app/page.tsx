"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";

export default function Home() {
  const router      = useRouter();
  const accessToken = useAuthStore(s => s.accessToken);

  useEffect(() => {
    router.replace(accessToken ? "/dashboard" : "/auth");
  }, [accessToken, router]);

  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-4xl animate-float">✒️</div>
    </div>
  );
}
