// Example of a page where each signed-in person keeps their own entries and reads what the owner posts. RecordBook shows its add and edit buttons only to people allowed to use them.
import { MemberGate, MemberMenu, Page, PageHeader, RecordBook, type RecordField } from "@maya/kit";

const HOMEWORK: RecordField[] = [
  { name: "title", label: "Homework", required: true },
  { name: "subject", label: "Subject", type: "choice", options: ["Maths", "Science", "English"] },
  { name: "due", label: "Due on", type: "date" },
  { name: "done", label: "Done", type: "yesno" },
];

const NOTICE: RecordField[] = [
  { name: "title", label: "Notice", required: true },
  { name: "body", label: "Details", type: "long" },
];

export default function Members() {
  return (
    <Page>
      <PageHeader title="Your class" subtitle="Notices from the teacher and your own homework list." actions={<MemberMenu />} />
      <MemberGate title="For students" description="Sign in to see notices and keep your homework list.">
        <RecordBook collection="notices" title="Notices" fields={NOTICE} addLabel="Post a notice" empty="No notices yet" />
        <RecordBook collection="homework" title="My homework" fields={HOMEWORK} filterBy="subject" addLabel="Add homework" />
      </MemberGate>
    </Page>
  );
}
