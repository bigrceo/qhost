import type { Metadata } from "next";
import Link from "next/link";
import { Scramble } from "@/components/q/Scramble";
import { UPDATES } from "@/lib/updates";

export const metadata: Metadata = { title: "Updates", description: "The qHOST ship log: every change that is live on the site or on chain, newest first." };

const TAG = { site: "var(--ice)", chain: "#8ef0b4", fix: "#ffcc66" } as const;

export default function UpdatesPage() {
  const days = [...new Set(UPDATES.map((u) => u.day))];
  return (
    <div className="wrap" style={{ padding: "48px 0 80px" }}>
      <Scramble as="h1" className="h-l" text="ship log." />
      <p className="lede" style={{ marginTop: 16 }}>Every change that is live on qHOST, newest first. Nothing planned, nothing promised: if it is on this page you can use it or check it right now.</p>
      <p className="mono" style={{ fontSize: 12, color: "var(--mute)", marginTop: 18 }}>{UPDATES.length} updates shipped since launch</p>
      <div style={{ display: "grid", gap: 40, marginTop: 40, maxWidth: 760 }}>
        {days.map((day) => (
          <section key={day}>
            <h2 className="mono" style={{ fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--mute)" }}>{day}</h2>
            <div style={{ display: "grid", marginTop: 10 }}>
              {UPDATES.filter((u) => u.day === day).map((u) => (
                <div key={u.title} style={{ display: "grid", gridTemplateColumns: "64px minmax(0,1fr)", gap: 16, padding: "16px 0", borderTop: "1px solid var(--line)" }}>
                  <span className="mono" style={{ fontSize: 12, color: TAG[u.tag], paddingTop: 3 }}>{u.tag}</span>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 500 }}>{u.href ? <Link href={u.href}>{u.title}</Link> : u.title}</div>
                    <p style={{ fontSize: 14.5, color: "var(--ink2)", marginTop: 4, lineHeight: 1.5 }}>{u.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
