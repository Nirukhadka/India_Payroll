"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useAction, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import {
  SettingsScreen,
  btnOutline,
  btnPrimary,
  card,
  field,
  td,
  th,
} from "../../_parity/ui";

// Workspace API keys via the existing apiKeys module (admin-only create).
export default function AccessTokensPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const keys = useQuery(
    api.apiKeys.listMine,
    ws ? { workspaceId: ws } : "skip",
  );
  const create = useAction(api.apiKeys.create);
  const revoke = useMutation(api.apiKeys.revoke);
  const [name, setName] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  return (
    <SettingsScreen
      title="Access Tokens"
      help={
        <>
          The application can also be accessed through a Web service API. The{" "}
          <b>Access Token</b> that you specify here, is used to access the
          application through the web service API.
        </>
      }
    >
      <div className={`${card} space-y-4 p-5 text-xs`}>
        <p>
          The access tokens are used for authentication by remote applications
          via the REST API.
        </p>
        <div className="flex items-center gap-2">
          <input
            aria-label="Token name"
            placeholder="Token name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`${field} w-56`}
          />
          <button
            type="button"
            className={btnPrimary}
            disabled={!ws || !name.trim()}
            onClick={async () => {
              if (!ws) return;
              try {
                const r = await create({ workspaceId: ws, name: name.trim() });
                setSecret(r.key);
                setName("");
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Failed");
              }
            }}
          >
            Generate Access Token
          </button>
        </div>
        {secret && (
          <div className="rounded border border-amber-300 bg-amber-50 p-3">
            <p className="text-[#6B7A90]">
              Secret Access Key (copy it now; it will not be shown again):
            </p>
            <p className="mt-1 break-all font-mono text-sm">{secret}</p>
          </div>
        )}
      </div>
      <div className={card}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["Name", "Access Key ID", "Created", "Status", ""].map((c) => (
                <th key={c} className={th}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {keys?.map((k) => (
              <tr key={k._id}>
                <td className={td}>{k.name}</td>
                <td className={`${td} font-mono`}>{k.prefix}…</td>
                <td className={td}>
                  {new Date(k.createdAt).toLocaleDateString("en-IN")}
                </td>
                <td className={td}>{k.revoked ? "Revoked" : "Active"}</td>
                <td className={td}>
                  {!k.revoked && (
                    <button
                      type="button"
                      className={btnOutline}
                      onClick={async () => {
                        if (!window.confirm(`Revoke "${k.name}"?`)) return;
                        await revoke({ id: k._id });
                        toast.success("Revoked");
                      }}
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {keys?.length === 0 && (
          <p className="py-10 text-center text-xs text-[#6B7A90]">
            No access tokens generated
          </p>
        )}
      </div>
    </SettingsScreen>
  );
}
