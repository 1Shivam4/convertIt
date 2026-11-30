"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { navbarItems } from "../app/utils/vars";
import { NavbarItemsProps } from "../app/utils/typeDefinitions";

export default function NavItems() {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const pathname = usePathname();

  const isItemActive = (name: string) => {
    if (name === "Image") return pathname === "/images-convert" || pathname.startsWith("/tools/image");
    if (name === "PDF") return pathname === "/pdf" || pathname.startsWith("/pdf") || pathname.startsWith("/tools/pdf");
    if (name === "Media") return pathname === "/media" || pathname.startsWith("/tools/media");
    if (name === "Developer Tools") return pathname === "/developer" || pathname.startsWith("/tools/developer");
    return false;
  };

  return (
    <nav className="hidden md:flex items-center gap-1">
      {navbarItems.map((item: NavbarItemsProps) => {
        const isOpen = activeMenu === item.name;
        const isActive = isItemActive(item.name);

        return (
          <div
            key={item.name}
            className="relative"
            onMouseEnter={() => setActiveMenu(item.name)}
            onMouseLeave={() => setActiveMenu(null)}
          >
            <button
              type="button"
              className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md transition-colors relative ${
                isActive
                  ? "text-foreground after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:bg-red-500 after:rounded-full after:shadow-[0_0_8px_rgba(239,68,68,0.8)]"
                  : isOpen
                  ? "text-foreground bg-accent"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
              }`}
            >
              <span>{item.name}</span>
              <ChevronDown
                className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-foreground" : ""
                }`}
              />
            </button>

            {/* Dropdown Menu */}
            {isOpen && item.itemsList && item.itemsList.length > 0 && (
              <div className="absolute top-full left-0 mt-1 w-72 rounded-xl bg-popover/95 border border-border shadow-2xl backdrop-blur-xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-3 py-1.5 border-b border-border/50 mb-1 flex items-center gap-2">
                  <Image
                    src={item.icon}
                    width={16}
                    height={16}
                    alt={item.name}
                    className="w-4 h-4 opacity-80"
                  />
                  <span>{item.name} Tools</span>
                </div>
                <div className="max-h-80 overflow-y-auto space-y-0.5 custom-scrollbar">
                  {item.itemsList.map((subItem) => (
                    <Link
                      key={subItem.name}
                      href={subItem.location}
                      className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-accent transition-colors group"
                    >
                      <div className="w-8 h-8 rounded-md bg-muted/60 border border-border flex items-center justify-center shrink-0 group-hover:border-red-500/50 group-hover:bg-red-500/10 transition-colors">
                        <Image
                          src={subItem.icon}
                          width={18}
                          height={18}
                          alt={subItem.name}
                          className="w-4 h-4"
                        />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground group-hover:text-red-500 transition-colors">
                          {subItem.name}
                        </div>
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {subItem.description}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
