import { createFileRoute, notFound } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const Arcade = lazy(() => import("../gaming/Arcade"));

export const Route = createFileRoute("/gaming-preview")({
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  component: () => (
    <Suspense fallback={<p>Loading table games…</p>}>
      <Arcade />
    </Suspense>
  ),
});
