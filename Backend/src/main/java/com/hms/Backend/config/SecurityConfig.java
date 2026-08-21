package com.hms.Backend.config;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Allow unauthenticated access to static assets and SPA entrypoints
                        .requestMatchers(
                                "/", "/index.html", "/favicon.ico", "/manifest.json", "/robots.txt",
                                "/static/**", "/assets/**", "/**/*.js", "/**/*.css", "/**/*.png", "/**/*.jpg",
                                "/**/*.svg",
                                "/error")
                        .permitAll()
                        // SPA navigation routes. These serve only the empty index.html shell so the React
                        // router can boot; all data still goes through the /api/** rules below, which are
                        // unchanged. Without these, refreshing a deep link returns 401 instead of the app.
                        .requestMatchers(
                                "/login", "/forgot-password", "/reset-password", "/first-login-setup",
                                "/lab", "/lab/**",
                                "/admin", "/admin/**",
                                "/nurse", "/nurse/**",
                                "/doctor", "/doctor/**",
                                "/receptionist", "/receptionist/**",
                                "/pharmacist", "/pharmacist/**",
                                "/patient", "/patient/**",
                                "/inventory", "/inventory/**",
                                "/medicine-groups", "/medicine-groups/**",
                                "/medicines", "/medicines/**",
                                "/notifications", "/notifications/**",
                                "/prescription", "/prescription/**",
                                "/prescriptions", "/prescriptions/**",
                                "/report-details", "/report-details/**",
                                "/settings", "/settings/**",
                                "/transactions", "/transactions/**")
                        .permitAll()
                        .requestMatchers(
                                "/api/auth/**",
                                "/api/admin/otp/**",
                                "/api/patient-portal/**",
                                "/api/appointment-management/**",
                                "/api/lab/reports/file/**", "/api/lab/inventory/reports/file/**",
                                "/uploads/**")
                        .permitAll()
                        // Security policy accessible by all authenticated staff
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/security/policy", "/api/admin/security/policy/**").authenticated()
                        // Allow specific roles to access shared admin endpoints
                        .requestMatchers("/api/admin/surgeries", "/api/admin/surgeries/**").hasAnyRole("ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/blood-units", "/api/admin/blood-units/**").hasAnyRole("ADMIN", "DOCTOR", "NURSE", "LAB_TECHNICIAN")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/beds", "/api/admin/beds/**").hasAnyRole("ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/wards", "/api/admin/wards/**").hasAnyRole("ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/consultation-rooms", "/api/admin/consultation-rooms/**").hasAnyRole("ADMIN", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/service-other-pricing", "/api/admin/service-other-pricing/**").hasAnyRole("ADMIN", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/doctor-duty-fee", "/api/admin/doctor-duty-fee/**", "/api/admin/doctor-duty", "/api/admin/doctor-duty/**").hasAnyRole("ADMIN", "RECEPTIONIST")
                        .requestMatchers("/api/admin/ambulance", "/api/admin/ambulance/**").hasAnyRole("ADMIN", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/admin/notifications", "/api/admin/notifications/**").authenticated()
                        .requestMatchers("/api/receptionist/notifications", "/api/receptionist/notifications/**").authenticated()
                        .requestMatchers("/api/pharmacist/prescriptions", "/api/pharmacist/prescriptions/**").hasAnyRole("PHARMACIST", "ADMIN", "DOCTOR", "RECEPTIONIST", "NURSE")
                        // Role-based access control per URL prefix
                        .requestMatchers("/api/admin", "/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/nurse/vitals/patient/**").hasAnyRole("NURSE", "ADMIN", "DOCTOR")
                        .requestMatchers("/api/doctor/inpatients/admit", "/api/doctor/inpatients/admit/**").hasAnyRole("DOCTOR", "ADMIN", "RECEPTIONIST")
                        .requestMatchers("/api/doctor", "/api/doctor/**").hasAnyRole("DOCTOR", "ADMIN")
                        .requestMatchers("/api/nurse", "/api/nurse/**").hasAnyRole("NURSE", "ADMIN")
                        .requestMatchers("/api/pharmacist", "/api/pharmacist/**").hasAnyRole("PHARMACIST", "ADMIN", "DOCTOR", "RECEPTIONIST", "NURSE")
                        .requestMatchers("/api/lab", "/api/lab/**").hasAnyRole("LAB_TECHNICIAN", "ADMIN", "DOCTOR", "NURSE")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/receptionist/opd-appointments", "/api/receptionist/opd-appointments/**").hasAnyRole("RECEPTIONIST", "ADMIN", "DOCTOR")
                        .requestMatchers(org.springframework.http.HttpMethod.PATCH, "/api/receptionist/opd-appointments/**").hasAnyRole("RECEPTIONIST", "ADMIN", "DOCTOR")
                        .requestMatchers("/api/receptionist", "/api/receptionist/**").hasAnyRole("RECEPTIONIST", "ADMIN")
                        .requestMatchers("/api/user", "/api/user/**").authenticated()
                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthenticationFilter,
                        org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class)
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\": \"Unauthorized\", \"message\": \""
                                    + authException.getMessage() + "\"}");
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
                            if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
                                response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED);
                                response.setContentType("application/json");
                                response.getWriter().write("{\"error\": \"Unauthorized\", \"message\": \"Full authentication is required to access this resource\"}");
                            } else {
                                response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_FORBIDDEN);
                                response.setContentType("application/json");
                                response.getWriter().write("{\"error\": \"Forbidden\", \"message\": \"" + accessDeniedException.getMessage() + "\"}");
                            }
                        }))
                .httpBasic(httpBasic -> httpBasic.disable())
                .formLogin(form -> form.disable());

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Comma-separated origin patterns. Defaults to local development so an unset value never breaks
    // a developer machine; production sets app.cors.allowed-origins to the real domain(s).
    @Value("${app.cors.allowed-origins:http://localhost:*,http://127.0.0.1:*}")
    private String allowedOrigins;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(
                Arrays.stream(allowedOrigins.split(","))
                        .map(String::trim)
                        .filter(origin -> !origin.isEmpty())
                        .toList());
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}