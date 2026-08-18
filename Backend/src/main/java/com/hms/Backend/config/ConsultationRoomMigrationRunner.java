package com.hms.Backend.config;

import com.hms.Backend.admin.model.ConsultationRoom;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Idempotent startup migration for ConsultationRoom lifecycle status.
 *
 * Purpose:
 *   Legacy rows created before the status column was introduced may have
 *   status == null.  This runner sets those rows to "Active" on every startup.
 *
 * Safety guarantees:
 *   - Rows already marked "Inactive" are NEVER touched.
 *   - Running this multiple times is always safe (idempotent).
 *   - No rows are created or deleted.
 *   - No duplicate records are produced.
 *
 * Order: runs after AdminUserSeeder (Order(2) vs default Order(Integer.MAX_VALUE)).
 */
@Component
@Order(2)
@RequiredArgsConstructor
@Slf4j
public class ConsultationRoomMigrationRunner implements CommandLineRunner {

    private final ConsultationRoomRepository consultationRoomRepository;

    @Override
    public void run(String... args) {
        List<ConsultationRoom> rooms = consultationRoomRepository.findAll();
        int repaired = 0;
        for (ConsultationRoom room : rooms) {
            // Only repair NULL status.  Do NOT overwrite an existing "Inactive" status.
            if (room.getStatus() == null) {
                room.setStatus("Active");
                consultationRoomRepository.save(room);
                repaired++;
                log.info("ConsultationRoomMigrationRunner: set status=Active for room id={} roomNumber={}",
                        room.getId(), room.getRoomNumber());
            }
        }
        if (repaired == 0) {
            log.info("ConsultationRoomMigrationRunner: no legacy null-status rows found — nothing to repair.");
        } else {
            log.info("ConsultationRoomMigrationRunner: repaired {} legacy ConsultationRoom row(s).", repaired);
        }
    }
}
