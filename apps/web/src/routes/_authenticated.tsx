import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

/**
 * The auth gate. beforeLoad runs BEFORE every child beforeLoad and loader —
 * a throw here means no child loader ever runs and no protected content gets
 * one frame of render. A fresh in-memory session answers without network
 * (hover preload stays cheap); an expired one attempts a refresh first.
 */
export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ context, location }) => {
    if (!(await context.auth.ensureSession())) {
      throw redirect({ to: "/login", search: { redirect: location.href } })
    }
  },
  component: Outlet,
})
