"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Upload, Compass, Info, Shield, Menu, X } from "lucide-react";
import { useState } from "react";

const navItems = [
  { href: "/predict", label: "Predict", icon: BarChart3 },
  { href: "/batch", label: "Batch", icon: Upload },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/about", label: "About", icon: Info },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setOpen(!open)}
        className="md:hidden fixed top-4 left-4 z-50 bg-navy text-white p-2.5 rounded-xl shadow-lg"
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="md:hidden fixed inset-0 bg-black/30 backdrop-blur-sm z-30"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-60 bg-white border-r border-gray-200 z-40 flex flex-col transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5">
          <div className="w-9 h-9 rounded-xl bg-navy flex items-center justify-center">
            <Shield className="text-white" size={18} />
          </div>
          <div>
            <span className="text-navy font-heading font-bold text-lg tracking-wide block leading-none">
              OLEA
            </span>
            <span className="text-grayMid text-[10px] tracking-widest uppercase">
              Insurance
            </span>
          </div>
        </div>

        <div className="px-4 mb-2">
          <div className="h-px bg-gray-100" />
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 space-y-0.5">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href === "/predict" && pathname === "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? "text-navy bg-gray-100"
                    : "text-grayMid hover:text-navy hover:bg-gray-50"
                }`}
              >
                <item.icon size={17} className={active ? "text-teal" : ""} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100">
          <p className="text-grayMid text-[11px]">v1.0.0</p>
          <p className="text-navy/60 text-[11px] mt-0.5">OLEA Insurance Solutions</p>
        </div>
      </aside>
    </>
  );
}
