"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  KeyRound,
  Loader2,
  Mail,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import {
  changeCurrentAdminPassword,
  createNewAdminAccount,
  ensureCurrentAdminUserDoc,
  listTeamAdminAccounts,
  loadCurrentAdminProfile,
  sendAdminPasswordReset,
  updateCurrentAdminProfile,
  updateTeamAdminAccount,
} from "@/lib/firebase/adminAccountService";
import {
  isTemporaryBlobUrl,
  uploadMediaAsset,
} from "@/lib/firebase/storage";
import type { AdminRole, AdminTeamMember, SiteSettings } from "@/types/database";

interface AdminSettingsTabProps {
  adminEmail: string;
  adminRole: AdminRole;
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
  savingSettings: boolean;
  settingsStatus: string | null;
  onSaveSiteSettings: (e: React.FormEvent) => Promise<void>;
  onUploadLogo: (file: File) => Promise<void>;
}

export function AdminSettingsTab({
  adminEmail,
  adminRole,
  settings,
  setSettings,
  savingSettings,
  settingsStatus,
  onSaveSiteSettings,
  onUploadLogo,
}: AdminSettingsTabProps) {
  const isSuperAdmin = adminRole === "super_admin";

  // Admin profile & security readiness state
  const [uid, setUid] = useState("");
  const [hasFirestoreDoc, setHasFirestoreDoc] = useState(true);
  const [verifyingDoc, setVerifyingDoc] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<AdminRole>(adminRole);
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoProgress, setPhotoProgress] = useState(0);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);

  // Team directory state (super_admin management)
  const [teamMembers, setTeamMembers] = useState<AdminTeamMember[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);
  const [teamBusyUid, setTeamBusyUid] = useState<string | null>(null);
  const [teamStatus, setTeamStatus] = useState<string | null>(null);

  // Password change & reset state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetEmail, setResetEmail] = useState(adminEmail);
  const [savingPassword, setSavingPassword] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);

  // New account creation state
  const [newAccName, setNewAccName] = useState("");
  const [newAccEmail, setNewAccEmail] = useState("");
  const [newAccPhone, setNewAccPhone] = useState("");
  const [newAccPassword, setNewAccPassword] = useState("");
  const [newAccRole, setNewAccRole] = useState<AdminRole>("super_admin");
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [accountStatus, setAccountStatus] = useState<string | null>(null);

  // Collapsible Site Settings drawer
  const [showSiteSettings, setShowSiteSettings] = useState(false);

  const loadTeam = useCallback(async () => {
    setTeamLoading(true);
    try {
      const members = await listTeamAdminAccounts();
      setTeamMembers(members);
    } catch {
      // Non-fatal if rules haven't allowed listing users yet
    } finally {
      setTeamLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadCurrentAdminProfile().then((prof) => {
      if (!active || !prof) return;
      setUid(prof.uid);
      setHasFirestoreDoc(prof.hasFirestoreDoc);
      setDisplayName(prof.displayName);
      setPhone(prof.phone);
      setRole(prof.role);
      setPhotoUrl(prof.photoUrl);
      if (prof.email) setResetEmail(prof.email);
    });
    void listTeamAdminAccounts()
      .then((members) => {
        if (active) setTeamMembers(members);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setTeamLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleEnsureAdminDoc = async () => {
    setVerifyingDoc(true);
    setProfileStatus(null);
    try {
      const prof = await ensureCurrentAdminUserDoc();
      setHasFirestoreDoc(prof.hasFirestoreDoc);
      setRole(prof.role);
      setProfileStatus(
        `Verified Firestore users/${prof.uid} (${prof.role}, active). It is safe to publish hardened firestore.rules.`
      );
      await loadTeam();
    } catch (err) {
      setProfileStatus(
        err instanceof Error
          ? err.message
          : "Could not verify users/{uid} document."
      );
    } finally {
      setVerifyingDoc(false);
    }
  };

  const handleProfilePhotoUpload = async (file: File) => {
    setUploadingPhoto(true);
    setPhotoProgress(0);
    setProfileStatus(null);
    try {
      const uploaded = await uploadMediaAsset(file, "avatars", (pct) =>
        setPhotoProgress(pct)
      );
      setPhotoUrl(uploaded.url);
    } catch (err) {
      setProfileStatus(
        err instanceof Error ? err.message : "Profile photo upload failed."
      );
    } finally {
      setUploadingPhoto(false);
      setPhotoProgress(0);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isTemporaryBlobUrl(photoUrl)) {
      setProfileStatus("Temporary blob: URLs cannot be saved.");
      return;
    }
    setSavingProfile(true);
    setProfileStatus(null);
    try {
      await updateCurrentAdminProfile({
        displayName,
        phone,
        role: isSuperAdmin ? role : adminRole,
        photoUrl,
      });
      setHasFirestoreDoc(true);
      setProfileStatus("Admin profile saved successfully.");
      await loadTeam();
    } catch (err) {
      setProfileStatus(
        err instanceof Error ? err.message : "Unable to update admin profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (newPassword.length < 6) {
      setPasswordStatus("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus("New password and confirmation do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      await changeCurrentAdminPassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus("Password updated successfully.");
    } catch (err) {
      setPasswordStatus(
        err instanceof Error ? err.message : "Unable to change password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSendReset = async () => {
    if (!resetEmail.trim()) return;
    setSendingReset(true);
    setPasswordStatus(null);
    try {
      await sendAdminPasswordReset(resetEmail);
      setPasswordStatus(`Password reset email sent to ${resetEmail.trim()}.`);
    } catch (err) {
      setPasswordStatus(
        err instanceof Error
          ? err.message
          : "Could not send password reset email."
      );
    } finally {
      setSendingReset(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      setAccountStatus("Only Super Admins can create new admin accounts.");
      return;
    }
    setAccountStatus(null);
    if (newAccPassword.length < 6) {
      setAccountStatus("Account password must be at least 6 characters.");
      return;
    }
    setCreatingAccount(true);
    try {
      await createNewAdminAccount({
        email: newAccEmail,
        password: newAccPassword,
        displayName: newAccName || newAccEmail.split("@")[0],
        phone: newAccPhone,
        role: newAccRole,
      });
      setAccountStatus(
        `Created ${
          newAccRole === "super_admin" ? "Super Admin" : "Admin"
        } account for ${newAccEmail.trim()}.`
      );
      setNewAccName("");
      setNewAccEmail("");
      setNewAccPhone("");
      setNewAccPassword("");
      await loadTeam();
    } catch (err) {
      setAccountStatus(
        err instanceof Error ? err.message : "Unable to create account."
      );
    } finally {
      setCreatingAccount(false);
    }
  };

  const handleToggleMemberActive = async (member: AdminTeamMember) => {
    if (!isSuperAdmin) return;
    setTeamBusyUid(member.uid);
    setTeamStatus(null);
    try {
      await updateTeamAdminAccount(member.uid, { isActive: !member.isActive });
      setTeamStatus(
        `${member.email || member.uid} is now ${
          !member.isActive ? "Active" : "Suspended"
        }.`
      );
      await loadTeam();
    } catch (err) {
      setTeamStatus(
        err instanceof Error ? err.message : "Unable to update team member."
      );
    } finally {
      setTeamBusyUid(null);
    }
  };

  const handleChangeMemberRole = async (
    member: AdminTeamMember,
    nextRole: AdminRole
  ) => {
    if (!isSuperAdmin) return;
    setTeamBusyUid(member.uid);
    setTeamStatus(null);
    try {
      await updateTeamAdminAccount(member.uid, { role: nextRole });
      setTeamStatus(
        `Updated ${member.email || member.uid} role to ${nextRole}.`
      );
      await loadTeam();
    } catch (err) {
      setTeamStatus(
        err instanceof Error ? err.message : "Unable to update role."
      );
    } finally {
      setTeamBusyUid(null);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]";

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold">Admin Settings</h1>
        <p className="text-sm text-[#737373]">
          Manage your administrator profile, security record, passwords, team
          accounts, and website links.
        </p>
      </div>

      {/* Security & RBAC Readiness Check */}
      {uid && (
        <div
          className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
            hasFirestoreDoc
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
              : "bg-amber-50 border-amber-300 text-amber-950"
          }`}
        >
          <div className="flex items-start gap-3">
            {hasFirestoreDoc ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-1">
              <p className="font-semibold text-sm">
                {hasFirestoreDoc
                  ? "Admin Security Record Verified"
                  : "Action Needed Before Publishing Tightened Security Rules"}
              </p>
              <p>
                Firebase UID: <code className="font-mono">{uid}</code> · Role:{" "}
                <strong>{adminRole}</strong> · Firestore{" "}
                <code>users/{uid}</code>:{" "}
                <strong>{hasFirestoreDoc ? "Active" : "Not created yet"}</strong>
              </p>
            </div>
          </div>

          {!hasFirestoreDoc && (
            <button
              type="button"
              disabled={verifyingDoc}
              onClick={handleEnsureAdminDoc}
              className="inline-flex items-center gap-2 rounded-full bg-[#090D12] text-white px-4 py-2 text-xs font-medium hover:bg-[#0284C7] transition-colors disabled:opacity-50"
            >
              {verifyingDoc && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Create &amp; Verify Admin Record</span>
            </button>
          )}
        </div>
      )}

      {/* 1. Admin Profile Settings */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Admin Profile</h2>
            <p className="text-xs text-[#737373]">
              Signed in as {adminEmail} ({adminRole})
            </p>
          </div>
        </div>

        {profileStatus && (
          <p className="rounded-xl bg-[#E0F2FE] text-[#090D12] px-4 py-2.5 text-sm">
            {profileStatus}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] p-4">
          <div className="h-16 w-16 rounded-full overflow-hidden bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0">
            {photoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={photoUrl}
                alt="Admin profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <ShieldCheck className="h-6 w-6 text-[#0284C7]" />
            )}
          </div>
          <div className="flex-1 min-w-[200px] space-y-2">
            <label className="inline-flex items-center gap-2 rounded-full bg-[#090D12] text-white px-4 py-1.5 text-xs font-medium cursor-pointer hover:bg-[#0284C7] transition-colors">
              {uploadingPhoto ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>
                {uploadingPhoto
                  ? `Uploading (${photoProgress}%)...`
                  : "Upload Profile Picture"}
              </span>
              <input
                type="file"
                accept="image/*"
                disabled={uploadingPhoto}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleProfilePhotoUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
            <input
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="Or paste profile image URL..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Admin Name
            </label>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Full Name"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Contact Number
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 ..."
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
              Role {!isSuperAdmin ? "(Managed by Super Admin)" : ""}
            </label>
            <select
              value={role}
              disabled={!isSuperAdmin}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className={`${inputCls} disabled:opacity-60`}
            >
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingProfile || uploadingPhoto}
          className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-2.5 text-sm font-medium transition-colors disabled:opacity-50"
        >
          {(savingProfile || uploadingPhoto) && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          <span>Save Admin Profile</span>
        </button>
      </form>

      {/* 2. Password & Reset Password */}
      <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">
              Password &amp; Password Reset
            </h2>
            <p className="text-xs text-[#737373]">
              Update your current password or send a Firebase password reset
              link.
            </p>
          </div>
        </div>

        {passwordStatus && (
          <p className="rounded-xl bg-[#E0F2FE] text-[#090D12] px-4 py-2.5 text-sm">
            {passwordStatus}
          </p>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 rounded-full bg-[#090D12] hover:bg-[#0284C7] text-white px-6 py-2.5 text-sm font-medium transition-colors"
          >
            {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Update Password</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center gap-3">
          <input
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="Account email for reset link..."
            className="flex-1 min-w-[220px] rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2 text-sm"
          />
          <button
            type="button"
            disabled={sendingReset}
            onClick={handleSendReset}
            className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-5 py-2 text-xs font-medium hover:border-[#38BDF8]"
          >
            {sendingReset ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Mail className="h-3.5 w-3.5 text-[#0284C7]" />
            )}
            <span>Send Password Reset Email</span>
          </button>
        </div>
      </div>

      {/* 3. Team Admin Accounts Directory & Provisioning (Super Admin Only for mutations) */}
      {isSuperAdmin && (
        <>
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">Team Admin Accounts</h2>
                  <p className="text-xs text-[#737373]">
                    Manage roles and active/suspended access enforced by
                    Firestore Security Rules.
                  </p>
                </div>
              </div>
              {teamLoading && (
                <Loader2 className="h-4 w-4 animate-spin text-[#0284C7]" />
              )}
            </div>

            {teamStatus && (
              <p className="rounded-xl bg-[#E0F2FE] text-[#090D12] px-4 py-2.5 text-sm">
                {teamStatus}
              </p>
            )}

            {teamMembers.length === 0 ? (
              <p className="text-xs text-[#737373]">
                No team user records found in Firestore <code>users</code>{" "}
                collection yet. Save your profile above to initialize your
                primary admin record.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {teamMembers.map((member) => {
                  const isSelf = member.uid === uid;
                  return (
                    <div
                      key={member.uid}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#111111]">
                          {member.displayName}{" "}
                          {isSelf && (
                            <span className="text-[11px] text-[#0284C7]">
                              (You)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#737373]">
                          {member.email} ·{" "}
                          <span className="font-mono text-[11px]">
                            {member.uid}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={member.role}
                          disabled={teamBusyUid === member.uid || isSelf}
                          onChange={(e) =>
                            void handleChangeMemberRole(
                              member,
                              e.target.value as AdminRole
                            )
                          }
                          className="rounded-xl border border-[#E2E8F0] bg-[#F4F7FA] px-2.5 py-1.5 text-xs font-medium disabled:opacity-60"
                        >
                          <option value="super_admin">Super Admin</option>
                          <option value="admin">Admin</option>
                        </select>

                        <button
                          type="button"
                          disabled={teamBusyUid === member.uid || isSelf}
                          onClick={() => void handleToggleMemberActive(member)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                            member.isActive
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
                              : "border-red-200 bg-red-50 text-red-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                          }`}
                        >
                          {member.isActive ? "Active" : "Suspended"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <form
            onSubmit={handleCreateAccount}
            className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">
                  Create New Admin Account
                </h2>
                <p className="text-xs text-[#737373]">
                  Provision a new Firebase admin login without signing out your
                  current session.
                </p>
              </div>
            </div>

            {accountStatus && (
              <p className="rounded-xl bg-[#E0F2FE] text-[#090D12] px-4 py-2.5 text-sm">
                {accountStatus}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  placeholder="Admin Name"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={newAccEmail}
                  onChange={(e) => setNewAccEmail(e.target.value)}
                  placeholder="newadmin@vvproperties.in"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Contact Number
                </label>
                <input
                  value={newAccPhone}
                  onChange={(e) => setNewAccPhone(e.target.value)}
                  placeholder="+91 ..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newAccPassword}
                  onChange={(e) => setNewAccPassword(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Role
                </label>
                <select
                  value={newAccRole}
                  onChange={(e) => setNewAccRole(e.target.value as AdminRole)}
                  className={inputCls}
                >
                  <option value="super_admin">Super Admin</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingAccount}
              className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-2.5 text-sm font-medium transition-colors"
            >
              {creatingAccount && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Create Admin Account</span>
            </button>
          </form>
        </>
      )}

      {/* 4. Compact Collapsible Site Settings Drawer */}
      <div className="rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSiteSettings((prev) => !prev)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#F4F7FA]/70 transition-colors"
        >
          <div className="flex items-center gap-3">
            <SlidersHorizontal className="h-4 w-4 text-[#0284C7]" />
            <div>
              <p className="text-sm font-semibold text-[#111111]">
                Configure Site Settings (Social Links, Contact &amp; Maps Embed)
              </p>
              <p className="text-xs text-[#737373]">
                YouTube, LinkedIn, Instagram, Facebook, X, Google Maps embed &amp;
                Search Console URL
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-[#737373] transition-transform ${
              showSiteSettings ? "rotate-180" : ""
            }`}
          />
        </button>

        {showSiteSettings && (
          <form
            onSubmit={onSaveSiteSettings}
            className="p-6 pt-2 border-t border-[#E2E8F0] space-y-5"
          >
            {settingsStatus && (
              <p className="rounded-xl bg-[#E0F2FE] text-[#090D12] px-4 py-2.5 text-sm">
                {settingsStatus}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.logo_url || "/assets/logo.png"}
                alt="Site logo"
                className="h-12 w-12 rounded-xl bg-white p-1 object-contain border border-[#E2E8F0]"
              />
              <div className="flex-1 min-w-[200px] space-y-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0284C7] cursor-pointer hover:underline">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Website Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void onUploadLogo(f);
                      e.target.value = "";
                    }}
                  />
                </label>
                <input
                  value={settings.logo_url}
                  onChange={(e) =>
                    setSettings({ ...settings, logo_url: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Phone Number
                </label>
                <input
                  value={settings.phone}
                  onChange={(e) =>
                    setSettings({ ...settings, phone: e.target.value })
                  }
                  placeholder="+91 ..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  WhatsApp Number
                </label>
                <input
                  value={settings.whatsapp_number}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsapp_number: e.target.value })
                  }
                  placeholder="+91 ..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Contact Email
                </label>
                <input
                  value={settings.email}
                  onChange={(e) =>
                    setSettings({ ...settings, email: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Office Address
                </label>
                <input
                  value={settings.office_address}
                  onChange={(e) =>
                    setSettings({ ...settings, office_address: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Instagram URL
                </label>
                <input
                  value={settings.instagram_url}
                  onChange={(e) =>
                    setSettings({ ...settings, instagram_url: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  YouTube URL
                </label>
                <input
                  value={settings.youtube_url}
                  onChange={(e) =>
                    setSettings({ ...settings, youtube_url: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  LinkedIn URL
                </label>
                <input
                  value={settings.linkedin_url}
                  onChange={(e) =>
                    setSettings({ ...settings, linkedin_url: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Facebook URL
                </label>
                <input
                  value={settings.facebook_url}
                  onChange={(e) =>
                    setSettings({ ...settings, facebook_url: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  X (Twitter) URL
                </label>
                <input
                  value={settings.x_url}
                  onChange={(e) =>
                    setSettings({ ...settings, x_url: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#737373] mb-1">
                  Google Maps Embed URL
                </label>
                <input
                  value={settings.google_maps_embed_url}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      google_maps_embed_url: e.target.value,
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-2.5 text-sm font-medium transition-colors"
            >
              {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Site Settings</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
