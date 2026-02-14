export const dashboardSummary = {
  patientUnderCare: 64,
  pendingVitals: 64,
  bedOccupancy: 64,
  urgentTasks: 64,
};

export const appointments = [
  { no: 15, pid: "HMS-18", name: "Nirsanth", doctor: "Dr. Thirumaran", date: "March 26, 2025", time: "09.00" },
  { no: 22, pid: "HMS-12", name: "Harikeshan", doctor: "Dr. Thirumaran", date: "March 26, 2025", time: "14.30" },
  { no: 56, pid: "HMS-9",  name: "Krishnamoorthy", doctor: "Dr. Thirumaran", date: "March 26, 2025", time: "16.00" },
  { no: 45, pid: "HMS-8",  name: "Raveedramoorthy", doctor: "Dr. Thirumaran", date: "March 26, 2025", time: "10.00" },
  { no: 39, pid: "HMS-2",  name: "Arulanantharasa", doctor: "Dr. Thirumaran", date: "March 29, 2025", time: "09.00" },
];

export const beds = [
  { id: "G-24-101", status: "available" },
  { id: "G-24-102", status: "occupied", patient: "Jane Doe", doctor: "Dr A Sharma", admission: "2024-03-08" },
  { id: "G-24-103", status: "cleaning" },
  { id: "ICU-1-01", status: "reserved" },
];

export const vitalsList = [
  { pid: "HMS-18", name: "Jane", doctor: "Dr. Thirumaran", wardBed: "G-24 / 102", last: "2025/5/10", status: "normal" },
  { pid: "HMS-12", name: "Charles", doctor: "Dr. Thirumaran", wardBed: "G-24 / 101", last: "2025/5/10", status: "critical" },
  { pid: "HMS-9", name: "Antony", doctor: "Dr. Thirumaran", wardBed: "G-24 / 103", last: "March 26, 2025", status: "missed" },
];

export const notifications = [
  { id: 1, title: "Emergency Alert", detail: "###########", when: "2024-10-26 10.30AM", read: false },
  { id: 2, title: "Emergency Alert", detail: "###########", when: "2024-10-26 10.30AM", read: true },
];

export const inventoryRows = [
  { name: "Augmentin 625 Duo Tablet", mid: "D06ID232435454", qty: "—", status: "rejected" },
  { name: "Azithral 500 Tablet", mid: "D06ID232435454", qty: "100", status: "approved" },
  { name: "Amoxyclav 625 Tablet", mid: "D06ID232435454", qty: "200", status: "pending" },
];
