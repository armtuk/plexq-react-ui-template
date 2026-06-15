import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

/** RBAC layer: nested inside _authenticated, so a session is already guaranteed — only the role is checked here. */
export const Route = createFileRoute("/_authenticated/_admin")({
  beforeLoad: ({ context }) => {
    if (!context.auth.hasRole("admin")) throw redirect({ to: "/forbidden" })
  },
  component: Outlet,
})
