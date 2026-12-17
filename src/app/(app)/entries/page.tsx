import type { Metadata } from "next";
import { EntriesView } from "./entries-view";

export const metadata: Metadata = { title: "Crowd Entries" };

export default function EntriesPage() {
  return <EntriesView />;
}
