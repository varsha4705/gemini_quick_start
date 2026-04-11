"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Bell, Database, Key, Save } from "lucide-react";

export default function AdminSettingsPage() {
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Platform configuration and admin preferences</p>
      </div>

      {/* Platform Settings */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <h2 className="text-sm font-semibold text-gray-900">Platform Access</h2>
        </div>
        <div className="p-5 space-y-4">
          {[
            { label: "Allow direct student registration",    desc: "Students can sign up without a college invite",      defaultOn: true  },
            { label: "Allow college self-registration",      desc: "Colleges can register themselves for the platform",  defaultOn: false },
            { label: "Require email verification",           desc: "New accounts must verify their email before access", defaultOn: true  },
            { label: "Maintenance mode",                     desc: "Block all non-admin access to the platform",         defaultOn: false },
          ].map((item) => (
            <ToggleRow key={item.label} label={item.label} desc={item.desc} defaultOn={item.defaultOn} />
          ))}
        </div>
      </motion.div>

      {/* Notification Settings */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
            <Bell className="w-4 h-4 text-blue-600" />
          </div>
          <h2 className="text-sm font-semibold text-gray-900">Notifications</h2>
        </div>
        <div className="p-5 space-y-4">
          {[
            { label: "New college registrations",   desc: "Notify when a college is added",         defaultOn: true  },
            { label: "New student signups",          desc: "Daily digest of new direct students",    defaultOn: false },
            { label: "Inactive college alerts",      desc: "Alert when a college has low engagement",defaultOn: true  },
          ].map((item) => (
            <ToggleRow key={item.label} label={item.label} desc={item.desc} defaultOn={item.defaultOn} />
          ))}
        </div>
      </motion.div>

      {/* Data Settings */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
            <Database className="w-4 h-4 text-teal-600" />
          </div>
          <h2 className="text-sm font-semibold text-gray-900">Data & Storage</h2>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Default max students per college</label>
            <input type="number" defaultValue={100} min={1}
              className="w-40 px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Student inactivity threshold (days)</label>
            <input type="number" defaultValue={14} min={1}
              className="w-40 px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-indigo-400" />
          </div>
        </div>
      </motion.div>

      {/* API Key */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}
        className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
            <Key className="w-4 h-4 text-amber-600" />
          </div>
          <h2 className="text-sm font-semibold text-gray-900">API Keys</h2>
        </div>
        <div className="p-5">
          <p className="text-xs text-gray-500 mb-3">Use these keys to access the Moddik Admin API programmatically.</p>
          <div className="flex items-center gap-2">
            <input readOnly value="sk-moddik-••••••••••••••••••••••••••••••••"
              className="flex-1 px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500 font-mono" />
            <button className="px-3 py-2 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 cursor-pointer">
              Reveal
            </button>
            <button className="px-3 py-2 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 cursor-pointer">
              Rotate
            </button>
          </div>
        </div>
      </motion.div>

      {/* Save */}
      <div className="flex justify-end">
        <button onClick={handleSave}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors cursor-pointer">
          <Save className="w-4 h-4" />
          {saved ? "Saved!" : "Save Changes"}
        </button>
      </div>
    </div>
  );
}

function ToggleRow({ label, desc, defaultOn }: { label: string; desc: string; defaultOn: boolean }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
      </div>
      <button onClick={() => setOn(!on)}
        className={`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 mt-0.5 cursor-pointer ${on ? "bg-indigo-600" : "bg-gray-200"}`}>
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : "translate-x-0.5"}`} />
      </button>
    </div>
  );
}
