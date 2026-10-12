import type { Metadata } from "next";

export const metadata: Metadata = { title: "Bounty", description: "The qHOST quantum bounty: ETH at a wallet with no key. Derive the key and it is yours. Anyone can add to the pot." };

export default function BountyLayout({ children }: { children: React.ReactNode }) { return children; }
