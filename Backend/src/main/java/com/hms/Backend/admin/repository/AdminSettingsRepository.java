package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AdminSettings;

public interface AdminSettingsRepository {

    AdminSettings getSettings();

    AdminSettings updateSettings(AdminSettings settings);
}
