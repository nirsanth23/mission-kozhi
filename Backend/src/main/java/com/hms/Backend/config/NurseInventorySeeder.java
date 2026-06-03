package com.hms.Backend.config;

import com.hms.Backend.nurse.model.NurseInventoryItem;
import com.hms.Backend.nurse.model.NurseSupplyRequest;
import com.hms.Backend.nurse.repository.NurseInventoryRepository;
import com.hms.Backend.nurse.repository.NurseSupplyRequestRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@Order(10)
public class NurseInventorySeeder implements CommandLineRunner {

    @Autowired
    private NurseInventoryRepository inventoryRepository;

    @Autowired
    private NurseSupplyRequestRepository supplyRequestRepository;

    @Override
    public void run(String... args) throws Exception {
        if (inventoryRepository.count() == 0) {
            System.out.println("Seeding Nurse Inventory...");
            
            NurseInventoryItem item1 = new NurseInventoryItem();
            item1.setItemName("Nitrile Gloves (M)");
            item1.setCategory("PPE");
            item1.setCurrentStock(120);
            item1.setReorderLevel(50);
            item1.setLocation("Store Room A");
            item1.setLastUpdated(LocalDateTime.now().minusHours(2));
            item1.setStatus("In Stock");
            inventoryRepository.save(item1);

            NurseInventoryItem item2 = new NurseInventoryItem();
            item2.setItemName("IV Set (Adult)");
            item2.setCategory("Consumables");
            item2.setCurrentStock(35);
            item2.setReorderLevel(40);
            item2.setLocation("Ward 402");
            item2.setLastUpdated(LocalDateTime.now().minusHours(3));
            item2.setStatus("Low Stock");
            inventoryRepository.save(item2);

            NurseInventoryItem item3 = new NurseInventoryItem();
            item3.setItemName("Syringes 5ml");
            item3.setCategory("Consumables");
            item3.setCurrentStock(28);
            item3.setReorderLevel(50);
            item3.setLocation("Ward 402");
            item3.setLastUpdated(LocalDateTime.now().minusHours(3).minusMinutes(5));
            item3.setStatus("Low Stock");
            inventoryRepository.save(item3);

            NurseInventoryItem item4 = new NurseInventoryItem();
            item4.setItemName("Normal Saline 500ml");
            item4.setCategory("Fluids");
            item4.setCurrentStock(12);
            item4.setReorderLevel(30);
            item4.setLocation("Store Room B");
            item4.setLastUpdated(LocalDateTime.now().minusHours(4));
            item4.setStatus("Critical");
            inventoryRepository.save(item4);

            NurseInventoryItem item5 = new NurseInventoryItem();
            item5.setItemName("Dressing Kit");
            item5.setCategory("Consumables");
            item5.setCurrentStock(8);
            item5.setReorderLevel(20);
            item5.setLocation("Ward 402");
            item5.setLastUpdated(LocalDateTime.now().minusHours(5));
            item5.setStatus("Critical");
            inventoryRepository.save(item5);

            System.out.println("Nurse Inventory seeded successfully!");
        }

        if (supplyRequestRepository.count() == 0) {
            System.out.println("Seeding Nurse Supply Requests...");

            NurseSupplyRequest req1 = new NurseSupplyRequest();
            req1.setRequestId("REQ-2025-076");
            req1.setRequestedBy("Nurse Anjali");
            req1.setItemName("IV Set (Adult)");
            req1.setStatus("Pending");
            supplyRequestRepository.save(req1);

            NurseSupplyRequest req2 = new NurseSupplyRequest();
            req2.setRequestId("REQ-2025-075");
            req2.setRequestedBy("Nurse Shamali");
            req2.setItemName("Dressing Kit");
            req2.setStatus("Pending");
            supplyRequestRepository.save(req2);

            NurseSupplyRequest req3 = new NurseSupplyRequest();
            req3.setRequestId("REQ-2025-074");
            req3.setRequestedBy("Nurse Prabha");
            req3.setItemName("Nitrile Gloves");
            req3.setStatus("Approved");
            supplyRequestRepository.save(req3);

            NurseSupplyRequest req4 = new NurseSupplyRequest();
            req4.setRequestId("REQ-2025-073");
            req4.setRequestedBy("Nurse Anjali");
            req4.setItemName("Normal Saline");
            req4.setStatus("Approved");
            supplyRequestRepository.save(req4);

            NurseSupplyRequest req5 = new NurseSupplyRequest();
            req5.setRequestId("REQ-2025-072");
            req5.setRequestedBy("Nurse Shamali");
            req5.setItemName("Surgical Masks");
            req5.setStatus("Ordered");
            supplyRequestRepository.save(req5);

            System.out.println("Nurse Supply Requests seeded successfully!");
        }
    }
}
