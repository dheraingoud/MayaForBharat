// Example of a public booking page: choices are kept in state and merged with the visitor's details.
import { BookingSlots, Card, Input, OrderForm, Page, PageHeader, rupees, Segmented, useCollection } from "@maya/kit";
import { useState } from "react";

const SERVICES = [{ name: "Haircut", price: 300 }, { name: "Colour", price: 1200 }];
const SLOTS = ["10:00", "11:00", "12:00", "15:00", "16:00", "17:00"];
const TODAY = new Date().toISOString().slice(0, 10);

export default function Booking() {
  const bookings = useCollection<{ service: string; date: string; slot: string; name: string; phone: string; note: string }>("bookings");
  const [service, setService] = useState(SERVICES[0].name);
  const [date, setDate] = useState(TODAY);
  const [slot, setSlot] = useState(SLOTS[0]);
  const price = SERVICES.find((item) => item.name === service)!.price;

  return (
    <Page>
      <PageHeader title="Book a visit" subtitle="Pick a service and a time that suits you." />
      <Card>
        <OrderForm submitLabel={`Book for ${rupees(price)}`} successMessage="Booked. We will call to confirm." onSubmit={(visitor) => bookings.add({ ...visitor, service, date, slot })}>
          <Segmented label="Service" options={SERVICES.map((item) => item.name)} value={service} onChange={setService} />
          <Input label="Date" type="date" min={TODAY} value={date} onChange={(event) => setDate(event.target.value)} />
          <BookingSlots slots={SLOTS} selected={slot} onPick={setSlot} />
        </OrderForm>
      </Card>
    </Page>
  );
}
