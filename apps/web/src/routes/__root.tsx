import type { QueryClient } from "@tanstack/react-query"
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router"
import { lazy, type ReactElement, Suspense } from "react"
import { useTranslation } from "react-i18next"
import { NotFoundPage } from "~/components/errors/not-found-page.tsx"
import { AppSidebar } from "~/components/shell/app-sidebar.tsx"
import { Header } from "~/components/shell/header.tsx"
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar.tsx"
import { Toaster } from "~/components/ui/sonner.tsx"
import type { AuthContext } from "~/features/auth/adapter.ts"
import { usePrefsStore } from "~/stores/prefs.ts"

interface RouterContext {
  queryClient: QueryClient
  auth: AuthContext
}

// Dev-only and lazy so devtools never reach the production bundle; excluded from
// vitest browser mode too (MODE === "test") to keep axe audits about the app.
const showDevtools = import.meta.env.DEV && import.meta.env.MODE !== "test"
const RouterDevtools = showDevtools
  ? lazy(async () => ({ default: (await import("@tanstack/react-router-devtools")).TanStackRouterDevtools }))
  : (): null => null

const RootLayout = (): ReactElement => {
  const { t } = useTranslation()
  const sidebarOpen = usePrefsStore((state) => state.sidebarOpen)
  const setSidebarOpen = usePrefsStore((state) => state.setSidebarOpen)

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-background focus:p-2 focus:ring-2 focus:ring-ring"
      >
        {t(($) => $.skipToContent)}
      </a>
      <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <AppSidebar />
        <SidebarInset>
          <Header />
          <main id="main-content" className="flex-1">
            <Outlet />
          </main>
        </SidebarInset>
      </SidebarProvider>
      <Toaster closeButton toastOptions={{ classNames: { toast: "cn-toast" }, closeButtonAriaLabel: t(($) => $.toast.close) }} />
      <Suspense>
        <RouterDevtools />
      </Suspense>
    </>
  )
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: () => <NotFoundPage />,
})
