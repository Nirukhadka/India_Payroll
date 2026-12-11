# VMware Runtime Errors

- `journalctl -u indiapay-staging.service -n 15 --no-pager`:
  - `Next.js 14.2.35` started cleanly (`Ready in 1065ms`).
  - Zero unhandled exceptions or 500 errors observed.
  - Only benign Next.js warnings (`metadataBase` not set, Node `util._extend` deprecation).
