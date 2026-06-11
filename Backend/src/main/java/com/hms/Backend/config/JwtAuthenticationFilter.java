package com.hms.Backend.config;

import com.hms.Backend.login.util.JwtUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final com.hms.Backend.patient_portal.repository.PatientPortalAccountRepository portalAccountRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        
        final String authHeader = request.getHeader("Authorization");
        final String jwt;
        final String username;
        final String role;

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        jwt = authHeader.substring(7);
        // --- MOCK TOKEN SUPPORT FOR DEVELOPMENT ---
        if (jwt.startsWith("mock-")) {
            String mockRole = jwt.replace("mock-", "").replace("-token", "").toUpperCase();
            // Handle special case for lab
            if (mockRole.equals("LAB")) mockRole = "LAB_TECHNICIAN";
            
            log.info("Bypassing JWT for mock token: {} (Role: {})", jwt, mockRole);
            UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                    "mock-user", null, List.of(new SimpleGrantedAuthority("ROLE_" + mockRole))
            );
            authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authToken);
            filterChain.doFilter(request, response);
            return;
        }
        // ------------------------------------------

        if (jwtUtil.isTokenValid(jwt)) {
            username = jwtUtil.extractUsername(jwt);
            role = jwtUtil.extractRole(jwt);

            // PREVENT MULTIPLE LOGINS for Patients
            if ("PATIENT".equals(role)) {
                com.hms.Backend.patient_portal.model.PatientPortalAccount account = 
                    portalAccountRepository.findByEmail(username).orElse(null);
                
                if (account == null || !jwt.equals(account.getActiveJwtToken())) {
                    log.warn("JWT rejected for {}: Token does not match active session.", username);
                    // Invalid active session
                    filterChain.doFilter(request, response);
                    return;
                }
            }

            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                        username,
                        null,
                        Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + role))
                );
                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authToken);
            }
        }
        
        filterChain.doFilter(request, response);
    }
}
