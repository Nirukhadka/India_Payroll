"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Building,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Globe,
  HelpCircle,
  Save,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function CompanyInfoPage() {
  const [showHelp, setShowHelp] = useState(true);
  const companyData = useQuery(api.systemSettings.getCompanySettings);
  const updateSettings = useMutation(api.systemSettings.updateCompanySettings);

  const [companyName, setCompanyName] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [country, setCountry] = useState("India");
  const [states, setStates] = useState("Karnataka");
  const [industry, setIndustry] = useState(
    "Information Technology & Software Services",
  );
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [currency, setCurrency] = useState("INR");
  const [pfNo, setPfNo] = useState("");
  const [tanNo, setTanNo] = useState("");
  const [panNo, setPanNo] = useState("");
  const [esiNo, setEsiNo] = useState("");
  const [linNo, setLinNo] = useState("");
  const [gstNo, setGstNo] = useState("");
  const [regCertNo, setRegCertNo] = useState("");
  const [twitter, setTwitter] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoEnabled, setLogoEnabled] = useState(true);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const [signatureEnabled, setSignatureEnabled] = useState(true);
  const [uploadingSig, setUploadingSig] = useState(false);

  const generateUploadUrl = useMutation(api.users.generateUploadUrl);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (companyData) {
      setCompanyName(companyData.companyName || "");
      setCompanyAddress(companyData.companyAddress || "");
      setCountry(companyData.country || "India");
      setStates(companyData.states || "Karnataka");
      setIndustry(
        companyData.industry || "Information Technology & Software Services",
      );
      setTimezone(companyData.timezone || "Asia/Kolkata");
      setCurrency(companyData.currency || "INR");
      setPfNo(companyData.pfNo || "");
      setTanNo(companyData.tanNo || "");
      setPanNo(companyData.panNo || "");
      setEsiNo(companyData.esiNo || "");
      setLinNo(companyData.linNo || "");
      setGstNo(companyData.gstNo || "");
      setRegCertNo(companyData.registrationCertificateNo || "");
      setTwitter(companyData.twitterHandle || "");
      const companyAny = companyData as Record<string, any>;
      if (companyAny.companyLogoUrl) {
        setLogoUrl(companyAny.companyLogoUrl);
        setLogoEnabled(true);
      }
      if (companyAny.signatureUploadUrl) {
        setSignatureUrl(companyAny.signatureUploadUrl);
        setSignatureEnabled(true);
      }
    }
  }, [companyData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      setFeedback({ type: "error", text: "Company Name is required." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await updateSettings({
        companyName: companyName.trim(),
        companyAddress: companyAddress.trim(),
        country,
        states,
        industry,
        timezone,
        currency,
        pfNo: pfNo.trim() || undefined,
        tanNo: tanNo.trim() || undefined,
        panNo: panNo.trim() || undefined,
        esiNo: esiNo.trim() || undefined,
        linNo: linNo.trim() || undefined,
        gstNo: gstNo.trim() || undefined,
        registrationCertificateNo: regCertNo.trim() || undefined,
        twitterHandle: twitter.trim() || undefined,
      });
      setFeedback({
        type: "success",
        text: "Company settings updated successfully.",
      });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Failed to update company settings",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Help Banner matching greytHR */}
      {showHelp && (
        <div className="relative flex items-start justify-between rounded border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-2xs transition">
          <div className="flex gap-2.5 items-center">
            <span className="text-slate-600">
              Explore the Company Settings page with{" "}
              <a href="#" className="text-[#1877F2] hover:underline">
                help doc
              </a>{" "}
              and{" "}
              <a href="#" className="text-[#1877F2] hover:underline">
                faqs
              </a>
              .
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowHelp(false)}
            className="flex shrink-0 items-center gap-1 text-xs text-slate-600 hover:text-slate-900 whitespace-nowrap"
          >
            <span>Hide Help</span>
          </button>
        </div>
      )}

      {/* Feedback banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-xs font-semibold shadow-sm transition ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Form Container */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Building className="h-4 w-4 text-blue-600" />
              <span>General Information</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {/* Company Name */}
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                Company Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. IndiaPay Technologies Private Limited"
                required
              />
            </div>

            {/* Company Address */}
            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                Company Address
              </label>
              <textarea
                rows={3}
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="Registered business address..."
              />
            </div>

            {/* Country */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Country <span className="text-rose-500">*</span>
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="India">India</option>
                <option value="United Arab Emirates">
                  United Arab Emirates
                </option>
                <option value="Singapore">Singapore</option>
                <option value="United States">United States</option>
                <option value="United Kingdom">United Kingdom</option>
              </select>
            </div>

            {/* States */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                States
              </label>
              <select
                value={states}
                onChange={(e) => setStates(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="Karnataka">Karnataka</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
                <option value="Delhi">Delhi</option>
                <option value="Telangana">Telangana</option>
                <option value="Gujarat">Gujarat</option>
              </select>
            </div>

            {/* Industry */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Industry <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. Information Technology"
              />
            </div>

            {/* Time Zone */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Time Zone <span className="text-rose-500">*</span>
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="Asia/Kolkata">(UTC+05:30) Asia/Kolkata</option>
                <option value="Asia/Dubai">(UTC+04:00) Asia/Dubai</option>
                <option value="Asia/Singapore">
                  (UTC+08:00) Asia/Singapore
                </option>
                <option value="Europe/London">(UTC+00:00) Europe/London</option>
                <option value="America/New_York">
                  (UTC-05:00) America/New_York
                </option>
              </select>
            </div>

            {/* Currency */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Currency <span className="text-rose-500">*</span>
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="INR">Indian Rupee [INR]</option>
                <option value="USD">US Dollar [USD]</option>
                <option value="EUR">Euro [EUR]</option>
                <option value="AED">UAE Dirham [AED]</option>
                <option value="GBP">British Pound [GBP]</option>
              </select>
            </div>

            {/* PF No */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                PF No
              </label>
              <input
                type="text"
                value={pfNo}
                onChange={(e) => setPfNo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. BGMBN0012345000"
              />
            </div>

            {/* TAN No */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                TAN No
              </label>
              <input
                type="text"
                value={tanNo}
                onChange={(e) => setTanNo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. BLRI09876E"
              />
            </div>

            {/* PAN No */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                PAN No
              </label>
              <input
                type="text"
                value={panNo}
                onChange={(e) => setPanNo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. AABCI9876C"
              />
            </div>

            {/* ESI No */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                ESI No
              </label>
              <input
                type="text"
                value={esiNo}
                onChange={(e) => setEsiNo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. 53000987650000999"
              />
            </div>

            {/* LIN No */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                LIN No
              </label>
              <input
                type="text"
                value={linNo}
                onChange={(e) => setLinNo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. 1892837465"
              />
            </div>

            {/* GST No */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                GST No
              </label>
              <input
                type="text"
                value={gstNo}
                onChange={(e) => setGstNo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. 29AABCI9876C1Z8"
              />
            </div>

            {/* Registration Certificate No */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Registration Certificate No
              </label>
              <input
                type="text"
                value={regCertNo}
                onChange={(e) => setRegCertNo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. U72200KA2023PTC123456"
              />
            </div>

            {/* Twitter Handle */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Twitter Handle
              </label>
              <input
                type="text"
                value={twitter}
                onChange={(e) => setTwitter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                placeholder="e.g. @IndiaPayHR"
              />
            </div>
          </div>
        </div>

        {/* Branding & Logo Upload Section matching greytHR */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-black text-slate-900">
              Company Branding
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* 1. Company Logo */}
            <div>
              <p className="font-bold text-slate-700 mb-1">Company Logo</p>
              <p className="text-[11px] text-slate-400 mb-3">
                Logo dimensions to be 210 x 70 pixels (max 2MB). GIF, JPG and
                PNG file formats are supported.
              </p>

              {logoUrl && logoEnabled ? (
                <div className="space-y-3">
                  <div className="relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3 shadow-xs min-h-[70px] min-w-[210px]">
                    <img
                      src={logoUrl}
                      alt="Company Logo"
                      className="max-h-[70px] max-w-[210px] object-contain"
                    />
                    <span className="absolute top-1 right-1 inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Active
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingLogo}
                      onClick={async () => {
                        setUploadingLogo(true);
                        try {
                          await updateSettings({
                            companyName,
                            companyAddress,
                            country,
                            states,
                            industry,
                            timezone,
                            currency,
                            pfNo: pfNo.trim() || undefined,
                            tanNo: tanNo.trim() || undefined,
                            panNo: panNo.trim() || undefined,
                            esiNo: esiNo.trim() || undefined,
                            linNo: linNo.trim() || undefined,
                            gstNo: gstNo.trim() || undefined,
                            registrationCertificateNo:
                              regCertNo.trim() || undefined,
                            twitterHandle: twitter.trim() || undefined,
                            companyLogoUrl: "",
                          });
                          setLogoEnabled(false);
                          setLogoUrl(null);
                          setFeedback({
                            type: "success",
                            text: "Company logo removed successfully.",
                          });
                        } catch (e: any) {
                          setFeedback({
                            type: "error",
                            text: e.message || "Failed to remove company logo",
                          });
                        } finally {
                          setUploadingLogo(false);
                        }
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold text-rose-600 border border-rose-200 bg-white hover:bg-rose-50 rounded-lg transition disabled:opacity-50"
                    >
                      Remove
                    </button>
                    <label className="cursor-pointer px-2.5 py-1 text-[11px] font-bold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition">
                      {uploadingLogo ? "Uploading..." : "Replace"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/gif"
                        className="hidden"
                        disabled={uploadingLogo}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          // Validation: max 2MB
                          if (file.size > 2 * 1024 * 1024) {
                            setFeedback({
                              type: "error",
                              text: "File size exceeds 2 MB. Please select a smaller logo.",
                            });
                            return;
                          }

                          // Validation: accept png, jpeg, jpg, gif
                          const validTypes = [
                            "image/png",
                            "image/jpeg",
                            "image/jpg",
                            "image/gif",
                          ];
                          if (!validTypes.includes(file.type)) {
                            setFeedback({
                              type: "error",
                              text: "Unsupported file format. Please upload PNG, JPG, JPEG, or GIF.",
                            });
                            return;
                          }

                          setUploadingLogo(true);
                          setFeedback(null);
                          try {
                            // 1. Get secure upload URL from Convex
                            const postUrl = await generateUploadUrl();
                            // 2. Post file directly to Convex storage
                            const result = await fetch(postUrl, {
                              method: "POST",
                              headers: { "Content-Type": file.type },
                              body: file,
                            });
                            if (!result.ok)
                              throw new Error(
                                "Failed to upload image to storage",
                              );
                            const { storageId } = await result.json();

                            // 3. Save storage reference in company settings
                            const derivedLogoUrl = `${process.env.NEXT_PUBLIC_CONVEX_URL || ""}/api/storage/${storageId}`;
                            await updateSettings({
                              companyName,
                              companyAddress,
                              country,
                              states,
                              industry,
                              timezone,
                              currency,
                              pfNo: pfNo.trim() || undefined,
                              tanNo: tanNo.trim() || undefined,
                              panNo: panNo.trim() || undefined,
                              esiNo: esiNo.trim() || undefined,
                              linNo: linNo.trim() || undefined,
                              gstNo: gstNo.trim() || undefined,
                              registrationCertificateNo:
                                regCertNo.trim() || undefined,
                              twitterHandle: twitter.trim() || undefined,
                              companyLogoUrl: derivedLogoUrl,
                            });
                            setLogoUrl(derivedLogoUrl);
                            setLogoEnabled(true);
                            setFeedback({
                              type: "success",
                              text: "Company logo uploaded and saved successfully.",
                            });
                          } catch (err: any) {
                            setFeedback({
                              type: "error",
                              text: err.message || "Logo upload failed",
                            });
                          } finally {
                            setUploadingLogo(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-xs">
                    <Upload className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {uploadingLogo ? "Uploading..." : "Upload Logo"}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/gif"
                      className="hidden"
                      disabled={uploadingLogo}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        // Validation: max 2MB
                        if (file.size > 2 * 1024 * 1024) {
                          setFeedback({
                            type: "error",
                            text: "File size exceeds 2 MB. Please select a smaller logo.",
                          });
                          return;
                        }

                        // Validation: accept png, jpeg, jpg, gif
                        const validTypes = [
                          "image/png",
                          "image/jpeg",
                          "image/jpg",
                          "image/gif",
                        ];
                        if (!validTypes.includes(file.type)) {
                          setFeedback({
                            type: "error",
                            text: "Unsupported file format. Please upload PNG, JPG, JPEG, or GIF.",
                          });
                          return;
                        }

                        setUploadingLogo(true);
                        setFeedback(null);
                        try {
                          // 1. Get secure upload URL from Convex
                          const postUrl = await generateUploadUrl();
                          // 2. Post file directly to Convex storage
                          const result = await fetch(postUrl, {
                            method: "POST",
                            headers: { "Content-Type": file.type },
                            body: file,
                          });
                          if (!result.ok)
                            throw new Error(
                              "Failed to upload image to storage",
                            );
                          const { storageId } = await result.json();

                          // 3. Save storage reference in company settings
                          const derivedLogoUrl = `${process.env.NEXT_PUBLIC_CONVEX_URL || ""}/api/storage/${storageId}`;
                          await updateSettings({
                            companyName,
                            companyAddress,
                            country,
                            states,
                            industry,
                            timezone,
                            currency,
                            pfNo: pfNo.trim() || undefined,
                            tanNo: tanNo.trim() || undefined,
                            panNo: panNo.trim() || undefined,
                            esiNo: esiNo.trim() || undefined,
                            linNo: linNo.trim() || undefined,
                            gstNo: gstNo.trim() || undefined,
                            registrationCertificateNo:
                              regCertNo.trim() || undefined,
                            twitterHandle: twitter.trim() || undefined,
                            companyLogoUrl: derivedLogoUrl,
                          });
                          setLogoUrl(derivedLogoUrl);
                          setLogoEnabled(true);
                          setFeedback({
                            type: "success",
                            text: "Company logo uploaded and saved successfully.",
                          });
                        } catch (err: any) {
                          setFeedback({
                            type: "error",
                            text: err.message || "Logo upload failed",
                          });
                        } finally {
                          setUploadingLogo(false);
                        }
                      }}
                    />
                  </label>
                  <p className="text-[11px] text-slate-400">
                    Supported formats: PNG, JPG, JPEG, GIF (under 2MB, 210 x 70
                    px)
                  </p>
                </div>
              )}
            </div>

            {/* 2. Company Digital Signature */}
            <div>
              <p className="font-bold text-slate-700 mb-1">
                Company Digital Signature
              </p>
              <p className="text-[11px] text-slate-400 mb-3">
                Authorized signatory image for payslips and letters. PNG
                transparent format recommended.
              </p>

              {signatureUrl && signatureEnabled ? (
                <div className="space-y-3">
                  <div className="relative inline-block rounded-xl border border-slate-200 bg-slate-50 p-2 shadow-xs">
                    <img
                      src={signatureUrl}
                      alt="Company Digital Signature"
                      className="h-16 max-w-[200px] object-contain"
                    />
                    <span className="absolute top-1 right-1 inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Active
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingSig}
                      onClick={async () => {
                        setUploadingSig(true);
                        try {
                          await updateSettings({
                            companyName,
                            companyAddress,
                            country,
                            states,
                            industry,
                            timezone,
                            currency,
                            pfNo: pfNo.trim() || undefined,
                            tanNo: tanNo.trim() || undefined,
                            panNo: panNo.trim() || undefined,
                            esiNo: esiNo.trim() || undefined,
                            linNo: linNo.trim() || undefined,
                            gstNo: gstNo.trim() || undefined,
                            registrationCertificateNo:
                              regCertNo.trim() || undefined,
                            twitterHandle: twitter.trim() || undefined,
                            signatureUploadUrl: "",
                          });
                          setSignatureEnabled(false);
                          setSignatureUrl(null);
                          setFeedback({
                            type: "success",
                            text: "Digital signature removed.",
                          });
                        } catch (e: any) {
                          setFeedback({
                            type: "error",
                            text: e.message || "Failed to update signature",
                          });
                        } finally {
                          setUploadingSig(false);
                        }
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold text-rose-600 border border-rose-200 bg-white hover:bg-rose-50 rounded-lg transition disabled:opacity-50"
                    >
                      Remove
                    </button>
                    <label className="cursor-pointer px-2.5 py-1 text-[11px] font-bold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg transition">
                      {uploadingSig ? "Uploading..." : "Replace"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg"
                        className="hidden"
                        disabled={uploadingSig}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          // Validation: max 1MB
                          if (file.size > 1 * 1024 * 1024) {
                            setFeedback({
                              type: "error",
                              text: "File size exceeds 1 MB. Please select a smaller signature.",
                            });
                            return;
                          }

                          // Validation: accept png, jpeg, jpg
                          const validTypes = [
                            "image/png",
                            "image/jpeg",
                            "image/jpg",
                          ];
                          if (!validTypes.includes(file.type)) {
                            setFeedback({
                              type: "error",
                              text: "Unsupported file format. Please upload PNG or JPG.",
                            });
                            return;
                          }

                          setUploadingSig(true);
                          setFeedback(null);
                          try {
                            const postUrl = await generateUploadUrl();
                            const result = await fetch(postUrl, {
                              method: "POST",
                              headers: { "Content-Type": file.type },
                              body: file,
                            });
                            if (!result.ok)
                              throw new Error(
                                "Failed to upload signature to storage",
                              );
                            const { storageId } = await result.json();

                            const derivedSigUrl = `${process.env.NEXT_PUBLIC_CONVEX_URL || ""}/api/storage/${storageId}`;
                            await updateSettings({
                              companyName,
                              companyAddress,
                              country,
                              states,
                              industry,
                              timezone,
                              currency,
                              pfNo: pfNo.trim() || undefined,
                              tanNo: tanNo.trim() || undefined,
                              panNo: panNo.trim() || undefined,
                              esiNo: esiNo.trim() || undefined,
                              linNo: linNo.trim() || undefined,
                              gstNo: gstNo.trim() || undefined,
                              registrationCertificateNo:
                                regCertNo.trim() || undefined,
                              twitterHandle: twitter.trim() || undefined,
                              signatureUploadUrl: derivedSigUrl,
                            });
                            setSignatureUrl(derivedSigUrl);
                            setSignatureEnabled(true);
                            setFeedback({
                              type: "success",
                              text: "Signature uploaded and saved successfully.",
                            });
                          } catch (err: any) {
                            setFeedback({
                              type: "error",
                              text: err.message || "Upload failed",
                            });
                          } finally {
                            setUploadingSig(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-xs">
                    <Upload className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {uploadingSig ? "Uploading..." : "Upload Signature"}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      className="hidden"
                      disabled={uploadingSig}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;

                        // Validation: max 1MB
                        if (file.size > 1 * 1024 * 1024) {
                          setFeedback({
                            type: "error",
                            text: "File size exceeds 1 MB. Please select a smaller signature.",
                          });
                          return;
                        }

                        // Validation: accept png, jpeg, jpg
                        const validTypes = [
                          "image/png",
                          "image/jpeg",
                          "image/jpg",
                        ];
                        if (!validTypes.includes(file.type)) {
                          setFeedback({
                            type: "error",
                            text: "Unsupported file format. Please upload PNG or JPG.",
                          });
                          return;
                        }

                        setUploadingSig(true);
                        setFeedback(null);
                        try {
                          const postUrl = await generateUploadUrl();
                          const result = await fetch(postUrl, {
                            method: "POST",
                            headers: { "Content-Type": file.type },
                            body: file,
                          });
                          if (!result.ok)
                            throw new Error(
                              "Failed to upload signature to storage",
                            );
                          const { storageId } = await result.json();

                          const derivedSigUrl = `${process.env.NEXT_PUBLIC_CONVEX_URL || ""}/api/storage/${storageId}`;
                          await updateSettings({
                            companyName,
                            companyAddress,
                            country,
                            states,
                            industry,
                            timezone,
                            currency,
                            pfNo: pfNo.trim() || undefined,
                            tanNo: tanNo.trim() || undefined,
                            panNo: panNo.trim() || undefined,
                            esiNo: esiNo.trim() || undefined,
                            linNo: linNo.trim() || undefined,
                            gstNo: gstNo.trim() || undefined,
                            registrationCertificateNo:
                              regCertNo.trim() || undefined,
                            twitterHandle: twitter.trim() || undefined,
                            signatureUploadUrl: derivedSigUrl,
                          });
                          setSignatureUrl(derivedSigUrl);
                          setSignatureEnabled(true);
                          setFeedback({
                            type: "success",
                            text: "Signature uploaded and saved successfully.",
                          });
                        } catch (err: any) {
                          setFeedback({
                            type: "error",
                            text: err.message || "Upload failed",
                          });
                        } finally {
                          setUploadingSig(false);
                        }
                      }}
                    />
                  </label>
                  <p className="text-[11px] text-slate-400">
                    Supported formats: PNG, JPG (under 1MB)
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save Settings"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
