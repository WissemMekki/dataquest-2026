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
        className="md:hidden fixed top-4 left-4 z-50 bg-navy text-white p-2 rounded-lg"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="md:hidden fixed inset-0 bg-black/40 z-30"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-60 bg-navy-dark z-40 flex flex-col transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-6 border-b border-navy-light">
          <Shield className="text-teal" size={28} />
          <span className="text-white font-heading font-bold text-xl tracking-wide">
            OLEA
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 mt-4">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href === "/predict" && pathname === "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors ${
                  active
                    ? "text-white bg-navy border-l-4 border-teal"
                    : "text-grayMid hover:text-white hover:bg-navy-light border-l-4 border-transparent"
                }`}
              >
                <item.icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-navy-light">
          <p className="text-grayMid text-xs">v1.0.0</p>
          <p className="text-gold text-xs mt-1">OLEA Insurance Solutions</p>
        </div>
      </aside>
    </>
  );
}
