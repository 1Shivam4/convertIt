import { navbarItems } from "@/app/utils/vars";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function SupportConversions() {
  return (
    <div className="space-y-10 sm:space-y-12">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold uppercase tracking-wider">
          <span>Comprehensive Format Hub</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          Supported Conversions &amp; Tools
        </h2>
        <p className="text-muted-foreground text-sm sm:text-base max-w-xl mx-auto">
          Everything you need to convert, compress, and edit files right in your
          browser.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {navbarItems.map((category) => (
          <div
            key={category.name}
            className="bg-card border border-border rounded-2xl p-6 flex flex-col justify-between hover:border-red-500/40 hover:bg-accent/40 transition-all group shadow-sm text-card-foreground"
          >
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-600/10 border border-red-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Image
                    src={category.icon}
                    width={22}
                    height={22}
                    alt={category.name}
                    className="w-5 h-5"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-lg">
                    {category.name} Tools
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {category.itemsList.length} popular formats
                  </span>
                </div>
              </div>

              <ul className="space-y-2 text-sm">
                {category.itemsList.slice(0, 4).map((tool) => (
                  <li key={tool.name}>
                    <Link
                      href={tool.location}
                      className="flex items-center justify-between text-muted-foreground hover:text-foreground py-1 transition-colors"
                    >
                      <span className="truncate">{tool.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-red-500 transition-colors" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 mt-4 border-t border-border">
              <Link
                href={category.itemsList[0]?.location || "/"}
                className="text-xs font-semibold text-red-500 hover:text-red-600 flex items-center gap-1 transition-colors"
              >
                <span>Explore all {category.name.toLowerCase()} tools</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
