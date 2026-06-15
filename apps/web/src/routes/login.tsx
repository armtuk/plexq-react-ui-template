import { createFileRoute, redirect, useNavigate, useRouter } from "@tanstack/react-router"
import { Schema } from "effect"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { LoginForm } from "~/features/auth/components/login-form.tsx"
import type { LoginRequest } from "~/features/auth/schema.ts"

// `redirect` is total (defaults to "") so exactOptionalPropertyTypes stays happy and bad input never errors the route.
const LoginSearch = Schema.standardSchemaV1(Schema.Struct({ redirect: Schema.optionalWith(Schema.String, { default: () => "" }) }))

const LoginPage = (): ReactElement => {
  const { t } = useTranslation()
  const router = useRouter()
  const navigate = useNavigate()
  const search = Route.useSearch()
  const { auth } = Route.useRouteContext()

  // invalidate() re-runs the guards with the new session BEFORE navigating into them.
  const submit = async (credentials: LoginRequest): Promise<void> => {
    await auth.login(credentials)
    await router.invalidate()
    await navigate({ to: search.redirect || "/" })
  }

  return (
    <div className="mx-auto max-w-sm space-y-4 p-8">
      <h1 className="text-2xl font-semibold">{t(($) => $.login.title)}</h1>
      <p className="text-sm text-muted-foreground">{t(($) => $.login.demoHint)}</p>
      <LoginForm onSubmitCredentials={submit} />
    </div>
  )
}

// Lives OUTSIDE the _authenticated layout — the guard redirecting here must never re-trigger itself.
export const Route = createFileRoute("/login")({
  validateSearch: LoginSearch,
  beforeLoad: ({ context, search }) => {
    if (context.auth.isAuthenticated()) throw redirect({ to: search.redirect || "/" })
  },
  component: LoginPage,
})
