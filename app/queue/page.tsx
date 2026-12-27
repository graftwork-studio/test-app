import type { Metadata } from "next";
import { QueueScreen } from "./queue-screen";

export const metadata: Metadata = { title: "Work queue · Graftwork app" };

/**
 * A work queue of 500 rows and 20 columns. It exists so that a design-system
 * release which breaks wide data tables fails here, before it reaches other apps.
 */
export default function QueuePage() {
  return <QueueScreen />;
}
