package com.hms.Backend.config;

import java.util.List;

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
                                "/pharmacist/**", "/pharmacist", "/error")
                        .permitAll()
                        .requestMatchers(
                                "/api/auth/**",
                                "/api/admin/otp/**",
                                "/api/patient-portal/**",
                                "/api/appointment-management/**",
                                "/api/lab/reports/file/**", "/api/lab/inventory/reports/file/**",
                                "/uploads/**")
                        .permitAll()
                        // Allow specific roles to access shared admin endpoints
                        .requestMatchers("/api/admin/surgeries/**").hasAnyRole("ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/blood-units/**").hasAnyRole("ADMIN", "DOCTOR", "NURSE", "LAB_TECHNICIAN")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/beds/**").hasAnyRole("ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/wards/**").hasAnyRole("ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/consultation-rooms/**").hasAnyRole("ADMIN", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/service-other-pricing/**").hasAnyRole("ADMIN", "RECEPTIONIST")
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/admin/doctor-duty-fee/**").hasAnyRole("ADMIN", "RECEPTIONIST")
                        .requestMatchers("/api/admin/ambulance/**").hasAnyRole("ADMIN", "RECEPTIONIST")
                        // Role-based access control per URL prefix
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/doctor/**").hasRole("DOCTOR")
                        .requestMatchers("/api/nurse/**").hasRole("NURSE")
                        .requestMatchers("/api/pharmacist/**").hasRole("PHARMACIST")
                        .requestMatchers("/api/lab/**").hasRole("LAB_TECHNICIAN")
                        .requestMatchers("/api/receptionist/**").hasRole("RECEPTIONIST")
                        .requestMatchers("/api/user/**").authenticated()
                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthenticationFilter,
                        org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class)
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\": \"Unauthorized\", \"message\": \""
                                    + authException.getMessage() + "\"}");
                        }))
                .httpBasic(httpBasic -> httpBasic.disable())
                .formLogin(form -> form.disable());

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}