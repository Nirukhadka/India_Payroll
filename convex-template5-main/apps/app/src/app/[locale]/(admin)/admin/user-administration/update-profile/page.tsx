"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { HelpStrip, btnOutline, btnPrimary, card } from "../../_hr-kit/hr-kit";
import { useAdminUsers } from "../use-admin-users";

const field = "w-72 rounded border border-[#CBD5E0] bg-white px-2 py-1.5 text-xs outline-none";

export default function UpdateUserProfilePage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const users = useAdminUsers();
  const [userId, setUserId] = useState("");
  const profile = useQuery(
    api.parityPeople.getUserProfile,
    ws && userId ? { workspaceId: ws, userId: userId as Id<"users"> } : "skip",
  );

  return (
    <>
      <HelpStrip>
        <p>
          The <b>Update User Profile</b> page enables you to set up a profile for a user with details such as a name,
          email ID, contact No, and profile photo. Select the User and click <b>Edit Profile</b> to get started.
        </p>
      </HelpStrip>

      <div className="space-y-4 pl-8 pt-4 text-xs text-slate-600">
        <label className="flex items-center gap-4">
          User
          <select value={userId} onChange={(e) => setUserId(e.target.value)} className={field}>
            <option value="" />
            {(users ?? []).map((u) => (
              <option key={u._id} value={u._id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>

        {ws && userId && profile && (
          <ProfileForm
            key={userId}
            ws={ws}
            userId={userId as Id<"users">}
            profile={profile}
            onClose={() => setUserId("")}
          />
        )}
      </div>
    </>
  );
}

function ProfileForm({
  ws,
  userId,
  profile,
  onClose,
}: {
  ws: Id<"workspaces">;
  userId: Id<"users">;
  profile: { name: string; email: string; phone: string; biography: string };
  onClose: () => void;
}) {
  const update = useMutation(api.parityPeople.updateUserProfile);
  const [v, setV] = useState(profile);
  const save = async () => {
    try {
      await update({ workspaceId: ws, userId, name: v.name, phone: v.phone, biography: v.biography });
      toast.success("Saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  return (
    <div className={`${card} max-w-xl space-y-3 p-5`}>
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#C9D3E6] text-base text-white">
          {v.name.slice(0, 1).toUpperCase()}
        </span>
        <button type="button" disabled title="Not available yet" className={btnOutline}>
          Upload Photo
        </button>
      </div>
      <label className="grid grid-cols-[110px_1fr] items-center">
        Name
        <input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={field} />
      </label>
      <label className="grid grid-cols-[110px_1fr] items-center">
        Email
        <input value={v.email} readOnly title="Email is the user's login and can't be changed here" className={`${field} bg-slate-50`} />
      </label>
      <label className="grid grid-cols-[110px_1fr] items-center">
        Contact No
        <input value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} className={field} />
      </label>
      <label className="grid grid-cols-[110px_1fr] items-start">
        Biography
        <textarea rows={3} value={v.biography} onChange={(e) => setV({ ...v, biography: e.target.value })} className={field} />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={save} disabled={!v.name.trim()} className={btnPrimary}>
          Save
        </button>
        <button type="button" onClick={onClose} className={btnOutline}>
          Cancel
        </button>
      </div>
    </div>
  );
}
