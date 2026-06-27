package com.hms.Backend.admin.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.service.DisposalRecordService;
import java.util.List;

@RestController
@RequestMapping("/api/admin/disposals")
public class DisposalRecordController {

    @Autowired
    private DisposalRecordService disposalRecordService;

    @GetMapping
    public List<DisposalRecord> getAllDisposals() {
        return disposalRecordService.getAllDisposalRecords();
    }
}
