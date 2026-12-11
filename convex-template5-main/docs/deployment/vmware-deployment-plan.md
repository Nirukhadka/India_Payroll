# VMware Staging Deployment Plan

1. **Target:** `nirmala@192.168.0.140:/home/nirmala/indiapay-staging` (do not touch `/home/nirmala/indiapay` or `/home/nirmala/apps`).
2. **Sync:** `rsync -az --delete --exclude node_modules --exclude .next --exclude '.env*' packages/backend/ apps/app/ ...`
3. **Build:** `cd ~/indiapay-staging/apps/app && bun run build`
4. **Restart:** `sudo systemctl restart indiapay-staging.service`
5. **Verify:** `systemctl is-active indiapay-staging.service`, `systemctl is-active nginx`, `curl -s -o /dev/null -w %{http_code} http://127.0.0.1:3000`.
