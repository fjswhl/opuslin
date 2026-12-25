import * as React from "react"

type LoadingStatusProps = Omit<
  React.ComponentProps<"p">,
  "role" | "aria-busy"
>

function LoadingStatus({ ...props }: LoadingStatusProps) {
  return <p role="status" data-slot="loading-status" {...props} />
}

export { LoadingStatus }
