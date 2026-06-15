import { type AnyFieldApi, useForm } from "@tanstack/react-form"
import { Schema } from "effect"
import type { TFunction } from "i18next"
import { type ReactElement, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "~/components/ui/button.tsx"
import { Field, FieldError, FieldLabel } from "~/components/ui/field.tsx"
import { Input } from "~/components/ui/input.tsx"
import type { LoginRequest } from "~/features/auth/schema.ts"

export interface LoginFormProps {
  onSubmitCredentials: (credentials: LoginRequest) => Promise<void>
}

/**
 * TanStack Form + Effect Schema via the Standard Schema bridge (ADR 0001).
 * The server "invalid credentials" banner is plain state, NOT setErrorMap —
 * onServer errors auto-clear on the next field validation (form#1297).
 */
export const LoginForm = ({ onSubmitCredentials }: LoginFormProps): ReactElement => {
  const { t } = useTranslation()
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm({
    defaultValues: { email: "", password: "" },
    validators: { onSubmit: loginValidator(t) },
    onSubmit: async ({ value }) => {
      setServerError(null)
      try {
        await onSubmitCredentials(value)
      } catch {
        setServerError(t(($) => $.login.invalidCredentials))
      }
    },
  })

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <form.Field name="email">
        {(field) => (
          <Field data-invalid={isFieldInvalid(field)}>
            <FieldLabel htmlFor={field.name}>{t(($) => $.login.email)}</FieldLabel>
            <Input
              id={field.name}
              name={field.name}
              type="email"
              autoComplete="email"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
              aria-invalid={isFieldInvalid(field)}
              aria-describedby={isFieldInvalid(field) ? errorIdFor(field) : undefined}
            />
            <FieldError id={errorIdFor(field)} errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>

      <form.Field name="password">
        {(field) => (
          <Field data-invalid={isFieldInvalid(field)}>
            <FieldLabel htmlFor={field.name}>{t(($) => $.login.password)}</FieldLabel>
            <Input
              id={field.name}
              name={field.name}
              type="password"
              autoComplete="current-password"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
              aria-invalid={isFieldInvalid(field)}
              aria-describedby={isFieldInvalid(field) ? errorIdFor(field) : undefined}
            />
            <FieldError id={errorIdFor(field)} errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>

      {serverError === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {serverError}
        </p>
      )}

      <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
        {([canSubmit, isSubmitting]) => (
          <Button type="submit" disabled={!canSubmit}>
            {isSubmitting ? t(($) => $.login.submitting) : t(($) => $.login.submit)}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}

// Built where t() is in scope — message annotations are localized, never module-scope strings.
const loginValidator = (t: TFunction) =>
  Schema.standardSchemaV1(
    Schema.Struct({
      email: Schema.String.pipe(Schema.nonEmptyString({ message: () => t(($) => $.login.emailRequired) })),
      password: Schema.String.pipe(Schema.nonEmptyString({ message: () => t(($) => $.login.passwordRequired) })),
    }),
  )

const isFieldInvalid = (field: AnyFieldApi): boolean => field.state.meta.isTouched && !field.state.meta.isValid

const errorIdFor = (field: AnyFieldApi): string => `${field.name}-error`
