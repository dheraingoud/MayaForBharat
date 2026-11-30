// Sample udhaar ledger page with stats, bar list, table and booking slots.
import { BarList, BookingSlots, Card, Ledger, rupees, StatCards, useCollection, type LedgerEntry } from "@maya/kit";
import { useState } from "react";

const ENTRIES: Omit<LedgerEntry, "id">[] = [
  { name: "Ravi Patil", amount: 640, kind: "credit" },
  { name: "Meena Tai", amount: 1285, kind: "credit" },
  { name: "Ravi Patil", amount: 200, kind: "payment" },
];

export default function Khata() {
  const khata = useCollection("khata", ENTRIES);
  const [slot, setSlot] = useState<string>();
  const credit = khata.items.filter((entry) => entry.kind === "credit");
  const given = credit.reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-5 px-4 py-8">
      <StatCards stats={[{ label: "Entries", value: khata.items.length }, { label: "Udhaar given", value: rupees(given) }]} />
      <Ledger entries={khata.items} />
      <Card title="By customer"><BarList format={rupees} data={credit.map((entry) => ({ name: entry.name, value: entry.amount }))} /></Card>
      <Card title="Delivery slot"><BookingSlots slots={["09:00", "11:00", "17:00", "19:00"]} taken={["11:00"]} selected={slot} onPick={setSlot} /></Card>
    </main>
  );
}
