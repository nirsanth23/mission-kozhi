package com.hms.Backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.TimeZone;

@SpringBootApplication
@EnableScheduling
public class BackendApplication {

	/**
	 * The hospital operates in a single timezone. Without this, the JVM inherits the
	 * host's zone -- Asia/Colombo on developer machines but UTC on the VPS -- which made
	 * every LocalDateTime.now() across the app record times 5h30m behind on the hosted
	 * server. Pinned here, before the context starts, so datasource/Hibernate init and
	 * every @CreationTimestamp pick it up too. Matches the zone the nurse module already
	 * hardcodes in HospitalClockProvider.
	 */
	private static final String HOSPITAL_TIMEZONE = "Asia/Colombo";

	public static void main(String[] args) {
		TimeZone.setDefault(TimeZone.getTimeZone(HOSPITAL_TIMEZONE));
		System.setProperty("user.timezone", HOSPITAL_TIMEZONE);
		SpringApplication.run(BackendApplication.class, args);
	}

	@Bean
	public CommandLineRunner alterColumnTypes(JdbcTemplate jdbcTemplate) {
		return args -> {
			try {
				jdbcTemplate.execute("ALTER TABLE doctors ALTER COLUMN profile_pic TYPE TEXT");
				jdbcTemplate.execute("ALTER TABLE doctors ALTER COLUMN nic_image TYPE TEXT");
				jdbcTemplate.execute("ALTER TABLE nurses ALTER COLUMN profile_pic TYPE TEXT");
				jdbcTemplate.execute("ALTER TABLE nurses ALTER COLUMN nic_image TYPE TEXT");
				jdbcTemplate.execute("ALTER TABLE receptionists ALTER COLUMN profile_pic TYPE TEXT");
				jdbcTemplate.execute("ALTER TABLE receptionists ALTER COLUMN nic_image TYPE TEXT");
				jdbcTemplate.execute("ALTER TABLE pharmacists ALTER COLUMN profile_pic TYPE TEXT");
				jdbcTemplate.execute("ALTER TABLE lab_technicians ALTER COLUMN profile_pic TYPE TEXT");
				System.out.println("Successfully altered column types to TEXT for profile pictures");
			} catch (Exception e) {
				System.out.println("Could not alter columns (they might already be TEXT): " + e.getMessage());
			}
		};
	}

}