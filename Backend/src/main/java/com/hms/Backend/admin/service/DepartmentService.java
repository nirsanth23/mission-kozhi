package com.hms.Backend.admin.service;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Sort;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.DepartmentRepository;

import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.dto.DepartmentDashboardStats;
import com.hms.Backend.admin.model.Bed;

import com.hms.Backend.admin.repository.SurgeryRepository;
import com.hms.Backend.doctor.repository.DressingRequestRepository;
import com.hms.Backend.admin.repository.DoctorDutyOpdRepository;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import com.hms.Backend.admin.model.ConsultationRoom;
import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.admin.model.DoctorDutyOpd;
import com.hms.Backend.admin.model.DoctorDutyConsultation;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import org.springframework.http.HttpStatus;

@Service
@ConditionalOnProperty(name = "admin.department.enabled", havingValue = "true", matchIfMissing = true)
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final BedRepository bedRepository;
    private final PhysicalRoomNumberValidator physicalRoomNumberValidator;
    private final com.hms.Backend.admin.repository.WardRepository wardRepository;
    private final SurgeryRepository surgeryRepository;
    private final DressingRequestRepository dressingRequestRepository;
    private final DoctorDutyOpdRepository doctorDutyOpdRepository;
    private final DoctorDutyConsultationRepository doctorDutyConsultationRepository;
    private final ConsultationRoomRepository consultationRoomRepository;

    public DepartmentService(DepartmentRepository departmentRepository, BedRepository bedRepository, com.hms.Backend.admin.repository.WardRepository wardRepository,
                             SurgeryRepository surgeryRepository, DressingRequestRepository dressingRequestRepository,
                             DoctorDutyOpdRepository doctorDutyOpdRepository, DoctorDutyConsultationRepository doctorDutyConsultationRepository,
                             ConsultationRoomRepository consultationRoomRepository, PhysicalRoomNumberValidator physicalRoomNumberValidator) {
        this.departmentRepository = departmentRepository;
        this.physicalRoomNumberValidator = physicalRoomNumberValidator;
        this.bedRepository = bedRepository;
        this.wardRepository = wardRepository;
        this.surgeryRepository = surgeryRepository;
        this.dressingRequestRepository = dressingRequestRepository;
        this.doctorDutyOpdRepository = doctorDutyOpdRepository;
        this.doctorDutyConsultationRepository = doctorDutyConsultationRepository;
        this.consultationRoomRepository = consultationRoomRepository;
    }

    @Transactional(readOnly = true)
    public List<Department> getDepartments() {
        return departmentRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }

    @Transactional(readOnly = true)
    public String getNextDepartmentCode() {
        return departmentRepository.findTopByOrderByIdDesc()
            .map(dept -> {
                String lastCode = dept.getCode();
                if (lastCode != null && lastCode.startsWith("DEP-")) {
                    try {
                        int num = Integer.parseInt(lastCode.substring(4));
                        return String.format("DEP-%03d", num + 1);
                    } catch (NumberFormatException e) {
                        return "DEP-001";
                    }
                }
                return "DEP-001";
            })
            .orElse("DEP-001");
    }

    @Transactional
    public Department createDepartment(Department payload) {
        Department department = new Department();
        updateEntityFromPayload(department, payload);
        return departmentRepository.save(department);
    }

    @Transactional
    public Department updateDepartment(Long id, Department payload) {
        Department department = findOrThrow(id);
        updateEntityFromPayload(department, payload);
        return departmentRepository.save(department);
    }

    private void updateEntityFromPayload(Department department, Department payload) {
        department.setName(payload.getName());
        department.setCode(payload.getCode());
        department.setType(payload.getType());
        department.setDescription(payload.getDescription());
        department.setBuilding(payload.getBuilding());
        department.setFloor(payload.getFloor());
        department.setRoom(payload.getRoom());
        department.setHodName(payload.getHodName());
        department.setHeadOfDepartmentId(payload.getHeadOfDepartmentId());
        department.setPhone(payload.getPhone());
        department.setEmail(payload.getEmail());
        department.setEmergencyContact(payload.getEmergencyContact());
        department.setStatus(payload.getStatus() != null ? payload.getStatus() : "Active");

        department.getWards().clear();
        if (payload.getWards() != null) {
            for (com.hms.Backend.admin.model.Ward payloadWard : payload.getWards()) {
                if (payloadWard.getId() != null) {
                    wardRepository.findById(payloadWard.getId()).ifPresent(department::addWard);
                }
            }
        }
    }

    @Transactional
    public Department updateStatus(Long id, String status) {
        Department department = findOrThrow(id);
        String newStatus = normalizeStatus(status);
        if ("inactive".equalsIgnoreCase(newStatus)) {
            validateDeactivation(department);
        }
        department.setStatus(newStatus);
        return departmentRepository.save(department);
    }

    @Transactional
    public void deleteDepartment(Long id) {
        Department department = findOrThrow(id);
        // Soft delete: check if department has active rooms/beds
        List<Bed> rooms = bedRepository.findByDepartmentId(id);
        boolean hasActiveRooms = rooms != null && !rooms.isEmpty();
        if (hasActiveRooms) {
            throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.BAD_REQUEST,
                "Department cannot be deleted because it has " + rooms.size() + " room(s) assigned. Please deactivate it instead."
            );
        }
        // Soft delete: set status to Inactive instead of removing row
        department.setStatus("Inactive");
        departmentRepository.save(department);
    }

    @Transactional(readOnly = true)
    public DepartmentDashboardStats getDepartmentDashboardStats() {
        List<Department> departments = departmentRepository.findAll();
        long totalDepts = departments.size();
        
        long hodsAssigned = departments.stream()
            .filter(d -> d.getHeadOfDepartmentId() != null || (d.getHodName() != null && !d.getHodName().isBlank()))
            .count();
        String hodRatio = hodsAssigned + "/" + (totalDepts > 0 ? totalDepts : 1);

        long activeStaff = 0;

        List<Bed> allBeds = bedRepository.findAll();
        long occupied = allBeds.stream()
            .filter(b -> b.getStatus() != null && !b.getStatus().equalsIgnoreCase("Available"))
            .count();
        int avgBedUtil = allBeds.isEmpty() ? 0 : (int) Math.round(((double) occupied / allBeds.size()) * 100);

        return new DepartmentDashboardStats(totalDepts, activeStaff, hodRatio, avgBedUtil);
    }

    private Department findOrThrow(Long id) {
        return departmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Department not found"));
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            return "Active";
        }
        return "inactive".equalsIgnoreCase(status) || "Inactive".equalsIgnoreCase(status) ? "Inactive" : "Active";
    }

    private void validateDeactivation(Department department) {
        if ("Operation Theatre".equalsIgnoreCase(department.getType()) ||
            (department.getName() != null && department.getName().toLowerCase().contains("theatre"))) {
            List<Bed> childRooms = bedRepository.findByDepartmentId(department.getId());
            for (Bed room : childRooms) {
                String roomIdent = room.getWardUnit();
                List<Surgery> surgeries = surgeryRepository.findByOtRoom(roomIdent);
                if (surgeries == null || surgeries.isEmpty()) {
                     surgeries = surgeryRepository.findByOtRoom("Room " + room.getBedNumber());
                }
                if (surgeries != null) {
                    for (Surgery s : surgeries) {
                        if ("Scheduled".equalsIgnoreCase(s.getStatus()) || "In Progress".equalsIgnoreCase(s.getStatus())) {
                            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This Operation Theatre has an active or upcoming surgery and cannot be deactivated.");
                        }
                    }
                }
            }
        } else if ("Dressing Room".equalsIgnoreCase(department.getType()) ||
                   (department.getName() != null && department.getName().toLowerCase().contains("dressing"))) {
            List<Bed> childRooms = bedRepository.findByDepartmentId(department.getId());
            for (Bed room : childRooms) {
                String roomIdent = room.getWardUnit();
                List<DressingRequest> requests = dressingRequestRepository.findOutpatientRequestsByRoomAndStatuses(
                        roomIdent, Arrays.asList("Pending", "In Progress"));
                if (requests == null || requests.isEmpty()) {
                    requests = dressingRequestRepository.findOutpatientRequestsByRoomAndStatuses(
                            "Room " + room.getBedNumber(), Arrays.asList("Pending", "In Progress"));
                }
                if (requests != null && !requests.isEmpty()) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This Dressing Room has an active operational dependency and cannot be deactivated.");
                }
            }
        } else if ("OPD Room".equalsIgnoreCase(department.getType()) ||
                   (department.getName() != null && department.getName().toLowerCase().contains("opd"))) {
            List<Bed> childRooms = bedRepository.findByDepartmentId(department.getId());
            List<DoctorDutyOpd> duties = doctorDutyOpdRepository.findAll();
            for (Bed room : childRooms) {
                String roomIdent = room.getWardUnit();
                for (DoctorDutyOpd duty : duties) {
                    if ((roomIdent != null && roomIdent.equalsIgnoreCase(duty.getUnitName())) ||
                        ("Room " + room.getBedNumber()).equalsIgnoreCase(duty.getUnitName())) {

                        boolean isActiveDuty = false;
                        if (duty.getDutyDate() != null) {
                            try {
                                LocalDate dutyDate = LocalDate.parse(duty.getDutyDate(), DateTimeFormatter.ofPattern("yyyy-MM-dd"));
                                if (!dutyDate.isBefore(LocalDate.now())) {
                                    isActiveDuty = true;
                                }
                            } catch (Exception e) {
                                // Default to active if we can't parse it just in case
                                isActiveDuty = true;
                            }
                        } else {
                            isActiveDuty = true;
                        }

                        if (isActiveDuty) {
                            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This OPD Room has a current or upcoming operational assignment and cannot be deactivated.");
                        }
                    }
                }
            }
        } else if ("Consultation".equalsIgnoreCase(department.getType()) ||
                   (department.getName() != null && department.getName().toLowerCase().contains("consultation"))) {
            List<ConsultationRoom> childRooms = consultationRoomRepository.findByDepartmentId(department.getId());
            List<DoctorDutyConsultation> duties = doctorDutyConsultationRepository.findAll();
            for (ConsultationRoom room : childRooms) {
                for (DoctorDutyConsultation duty : duties) {
                    if (room.getRoomNumber() != null && room.getRoomNumber().equalsIgnoreCase(duty.getAssignedRoom())) {
                        if (duty.getIsOff() == null || !duty.getIsOff()) {
                            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This Consultation Room has a current or upcoming clinical assignment and cannot be deactivated.");
                        }
                    }
                }
            }
        }
    }
    @Transactional(readOnly = true)
    public List<Bed> getRoomsForDepartment(Long departmentId) {
        return bedRepository.findByDepartmentId(departmentId);
    }

    @Transactional(readOnly = true)
    public int getNextRoomNumberForDepartment(Long departmentId) {
        Department dept = findOrThrow(departmentId);
        int floorNum = 1;
        try {
            String floorStr = dept.getFloor() != null ? dept.getFloor().replaceAll("[^0-9]", "") : "";
            if (!floorStr.isEmpty()) {
                floorNum = Integer.parseInt(floorStr);
            }
        } catch (Exception e) {}

        int maxRoomNum = floorNum * 100;
        List<Bed> deptRooms = bedRepository.findByDepartmentId(departmentId);
        for (Bed bed : deptRooms) {
            if (bed.getBedNumber() > maxRoomNum) {
                maxRoomNum = bed.getBedNumber();
            }
        }
        return maxRoomNum + 1;
    }

    @Transactional
    public Bed createDepartmentRoom(Long departmentId, Bed payload) {
        Department dept = findOrThrow(departmentId);
        Bed room = new Bed();
        room.setDepartmentId(dept.getId());
        room.setDepartment(dept.getName());
        room.setDepartmentCategory(dept.getType());
        room.setWardUnit(dept.getName()); // Use department name as wardUnit for backwards compatibility
        room.setStatus(payload.getStatus() != null ? payload.getStatus() : "Available");
        room.setRoomCategory(payload.getRoomCategory() != null ? payload.getRoomCategory() : "Service");
        room.setRoomType(payload.getRoomType() != null ? payload.getRoomType() : "General");
        
        int roomNum = payload.getBedNumber();
        if (roomNum <= 0) {
            roomNum = getNextRoomNumberForDepartment(departmentId);
        }
                if (payload.getFloor() != null && !payload.getFloor().trim().isEmpty()) {
            if (!String.valueOf(roomNum).startsWith(payload.getFloor().trim())) {
                throw new IllegalArgumentException("Room number must start with the floor number.");
            }
        }

        if (!physicalRoomNumberValidator.isRoomNumberAvailable(roomNum, null, null)) {
            throw new IllegalArgumentException("Room number already exists in the hospital.");
        }
        room.setBedNumber(roomNum);
        return bedRepository.save(room);
    }
}




