const fs = require('fs');

const dsFile = 'Backend/src/main/java/com/hms/Backend/receptionist/service/DoctorScheduleService.java';
let dsContent = fs.readFileSync(dsFile, 'utf8');

// Don't count Cancelled appointments when calculating booked slots
dsContent = dsContent.replace(
  /\.filter\(app -> normalizeTime\(app\.getAppointmentTime\(\)\)\.equals\(normalizedSlotStart\)\)/,
  '.filter(app -> normalizeTime(app.getAppointmentTime()).equals(normalizedSlotStart) && !"Cancelled".equalsIgnoreCase(app.getStatus()))'
);
fs.writeFileSync(dsFile, dsContent);

const amFile = 'Backend/src/main/java/com/hms/Backend/receptionist/service/AppointmentManagementService.java';
let amContent = fs.readFileSync(amFile, 'utf8');

// Filter out cancelled appointments from the final returned list, but keep them for the alerts
amContent = amContent.replace(
  /dashboard\.setTodayAppointments\(dayAppointments\);/,
  `dashboard.setTodayAppointments(dayAppointments.stream().filter(a -> !"Cancelled".equalsIgnoreCase(a.getStatus())).collect(Collectors.toList()));`
);

amContent = amContent.replace(
  /dashboard\.setAllAppointments\(allAppointments\);/,
  `dashboard.setAllAppointments(allAppointments.stream().filter(a -> !"Cancelled".equalsIgnoreCase(a.getStatus())).collect(Collectors.toList()));`
);

fs.writeFileSync(amFile, amContent);

console.log("Patched backend services.");
