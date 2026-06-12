import "i18next"

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common"
    resources: {
      common: typeof import("./locales/en/common.json")
      legal: typeof import("./locales/en/legal.json")
    }
    enableSelector: "optimize"
  }
}
