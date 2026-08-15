import sys

file_path = 'Backend/src/main/java/com/hms/Backend/admin/service/SurgeryService.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import_target = 'import com.hms.Backend.admin.dto.OTDashboardStats;'
import_replacement = 'import com.hms.Backend.admin.dto.OTDashboardStats;\nimport com.hms.Backend.admin.dto.OTAvailabilityDTO;'
content = content.replace(import_target, import_replacement)

# Add the OT availability logic
new_methods = """
    public List<OTAvailabilityDTO> getOTAvailability(LocalDate date, LocalTime startTime, LocalTime endTime) {
        if (startTime.isAfter(endTime)) {
            throw new IllegalArgumentException("Start time must be before end time");
        }

        List<Bed> allOTs = bedRepository.findAll().stream()
                .filter(b -> "OPERATION_THEATRE_ROOM".equals(b.getRoomCategory()))
                .collect(Collectors.toList());

        List<Surgery> daySurgeries = surgeryRepository.findBySurgeryDate(date).stream()
                .filter(s -> !"Cancelled".equalsIgnoreCase(s.getStatus()))
                .collect(Collectors.toList());

        List<OTAvailabilityDTO> result = new ArrayList<>();

        for (Bed ot : allOTs) {
            String otCanonicalName = "OT " + ot.getBedNumber();
            OTAvailabilityDTO dto = new OTAvailabilityDTO();
            dto.setBedId(ot.getId());
            dto.setRoomNumber(ot.getBedNumber());
            dto.setOtRoom(otCanonicalName);
            dto.setPhysicalStatus(ot.getStatus());

            if ("Maintenance".equalsIgnoreCase(ot.getStatus()) || "Unavailable".equalsIgnoreCase(ot.getStatus())) {
                dto.setAvailable(false);
                dto.setRemarks("OT is under maintenance or permanently unavailable.");
                result.add(dto);
                continue;
            }

            boolean isAvailable = true;
            String remarks = "Available";

            for (Surgery s : daySurgeries) {
                if (otCanonicalName.equalsIgnoreCase(s.getOtRoom())) {
                    if (s.getStartTime() != null && s.getEndTime() != null) {
                        if (s.getStartTime().isBefore(endTime) && s.getEndTime().isAfter(startTime)) {
                            isAvailable = false;
                            remarks = "Time overlap with existing booking: " + s.getStartTime() + " to " + s.getEndTime();
                            break;
                        }
                    }
                }
            }

            dto.setAvailable(isAvailable);
            dto.setRemarks(remarks);
            result.add(dto);
        }

        return result;
    }

    private void validateOTAvailability(Surgery surgery, Long excludeSurgeryId) {
        if (surgery.getSurgeryDate() == null || surgery.getStartTime() == null || surgery.getEndTime() == null) {
            return; 
        }
        
        List<Bed> allOTs = bedRepository.findAll().stream()
                .filter(b -> "OPERATION_THEATRE_ROOM".equals(b.getRoomCategory()))
                .collect(Collectors.toList());
                
        boolean otExists = allOTs.stream().anyMatch(b -> ("OT " + b.getBedNumber()).equalsIgnoreCase(surgery.getOtRoom()));
        if (!otExists) {
            throw new IllegalArgumentException("Validation Error: Invalid OT Room specified.");
        }

        List<Surgery> daySurgeries = surgeryRepository.findBySurgeryDate(surgery.getSurgeryDate()).stream()
                .filter(s -> !"Cancelled".equalsIgnoreCase(s.getStatus()))
                .filter(s -> excludeSurgeryId == null || !s.getId().equals(excludeSurgeryId))
                .collect(Collectors.toList());

        for (Surgery s : daySurgeries) {
            if (s.getOtRoom().equalsIgnoreCase(surgery.getOtRoom())) {
                if (s.getStartTime() != null && s.getEndTime() != null) {
                    if (s.getStartTime().isBefore(surgery.getEndTime()) && s.getEndTime().isAfter(surgery.getStartTime())) {
                        throw new IllegalArgumentException("Validation Error: OT is already booked for overlapping time slot (" + s.getStartTime() + " to " + s.getEndTime() + ").");
                    }
                }
            }
        }
    }
"""

create_target = """    public Surgery createSurgery(Surgery surgery) {
        return surgeryRepository.save(surgery);
    }"""
create_replacement = """    public Surgery createSurgery(Surgery surgery) {
        validateOTAvailability(surgery, null);
        return surgeryRepository.save(surgery);
    }"""
content = content.replace(create_target, create_replacement)

update_target = """    public Surgery updateSurgery(Long id, Surgery updatedSurgery) {
        return surgeryRepository.findById(id).map(surgery -> {"""
update_replacement = """    public Surgery updateSurgery(Long id, Surgery updatedSurgery) {
        validateOTAvailability(updatedSurgery, id);
        return surgeryRepository.findById(id).map(surgery -> {"""
content = content.replace(update_target, update_replacement)

# Inject new_methods right before the last closing brace
last_brace_idx = content.rfind('}')
content = content[:last_brace_idx] + new_methods + "\n}"

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated SurgeryService successfully")
