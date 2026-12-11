# Global Search — GreytHR vs IndiaPay Comparison

## 1. GreytHR Reference Status
- **Target**: `https://victorchasex.greythr.com/v3/portal/admin/home`
- **CDP Inspection Result**: `NOT VERIFIED` in live session — `Page.getFrameTree` and `Runtime.evaluate` confirmed the GreytHR Admin tab is stuck on `<app><div class="loader-full-width"><img src="https://linckia.cdn.greythr.com/assets/app-loading.gif" alt="loading">` with `<script src="http://localhost:4000/runtime.js" type="module"></script>`.
- **Reference Specification Used**: User-supplied GreytHR Global Search requirements (`Ctrl+K` / `Search Anything` → typing `"delete"` → `Quick Actions` → `Delete Employee` → `Your Apps > Employee > Main > Delete Employee` → `/en/admin/employee/admin-ops/delete-employee`).

## 2. IndiaPay Implementation (`command-palette.tsx` + `admin-topbar.tsx`)
- **Trigger**: `Search Anything` button in `apps/app/src/app/[locale]/(admin)/admin/admin-topbar.tsx` dispatches `KeyboardEvent("keydown", { key: "k", ctrlKey: true })`, handled by `CommandPalette` in `apps/app/src/app/[locale]/(dashboard)/_components/command-palette.tsx`.
- **Search Input**: `input[placeholder*="Jump to"]`
- **Quick Actions Section**: Renders `Quick Actions` header with `Delete Employee` and subtitle path `Your Apps > Employee > Main > Delete Employee`.
- **Navigation**: Clicking `Delete Employee` navigates to `/en/admin/employee/admin-ops/delete-employee`.

## 3. Classification
- **Ctrl+K Global Search Trigger**: `VERIFIED MATCH` (verified in authenticated CDP run)
- **Quick Actions → Delete Employee**: `VERIFIED MATCH` (verified in authenticated CDP run; screenshot `global_search_delete.png`)
- **Navigation Path (`Your Apps > Employee > Main > Delete Employee`)**: `VERIFIED MATCH`
- **GreytHR Live DOM / AX Tree Comparison**: `NOT VERIFIED` (GreytHR Admin tab stuck on loading spinner)
