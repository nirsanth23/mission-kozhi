package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.hms.Backend.admin.model.AdminSettings;

public interface AdminSettingsRepository extends JpaRepository<AdminSettings, Long> {
}
