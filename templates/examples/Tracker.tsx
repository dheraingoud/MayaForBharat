// Example of a private record-keeping page with live totals. RecordBook already adds, searches, filters, edits and deletes.
import { BarChart, Page, PageHeader, RecordBook, rupees, StatCards, useCollection, type RecordField } from "@maya/kit";

const CATEGORIES = ["Food", "Travel", "Bills", "Other"];
const FIELDS: RecordField[] = [
  { name: "note", label: "What for", required: true },
  { name: "category", label: "Category", type: "choice", options: CATEGORIES },
  { name: "date", label: "Date", type: "date", required: true },
  { name: "amount", label: "Amount", type: "money", required: true },
  { name: "bill", label: "Photo of the bill", type: "photo" },
];

type Expense = { note: string; category: string; date: string; amount: number; bill?: string };

export default function Tracker() {
  const { items } = useCollection<Expense>("expenses");
  const month = new Date().toISOString().slice(0, 7);
  const recent = items.filter((item) => item.date.startsWith(month));
  const total = recent.reduce((sum, item) => sum + item.amount, 0);
  const byCategory = CATEGORIES.map((name) => ({ name, value: recent.filter((item) => item.category === name).reduce((sum, item) => sum + item.amount, 0) }));

  return (
    <Page>
      <PageHeader title="Expenses" subtitle="Everything you spent this month." />
      <StatCards stats={[{ label: "This month", value: rupees(total) }, { label: "Entries", value: recent.length }]} />
      {total > 0 && <BarChart data={byCategory} format={rupees} />}
      <RecordBook collection="expenses" fields={FIELDS} filterBy="category" addLabel="Add expense" empty="No expenses yet. Add your first one." />
    </Page>
  );
}
