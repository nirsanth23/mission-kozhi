package com.hms.Backend.admin.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import java.util.List;

@Service
public class DisposalRecordService {

    @Autowired
    private DisposalRecordRepository disposalRecordRepository;

    @Transactional(readOnly = true)
    public List<DisposalRecord> getAllDisposalRecords() {
        return disposalRecordRepository.findAllByOrderByDisposedAtDesc();
    }

    @Transactional
    public DisposalRecord saveDisposalRecord(DisposalRecord record) {
        return disposalRecordRepository.save(record);
    }
}
