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
    private final com.hms.Backend.login.repository.UserRepository userRepository;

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
            } else {
                // For staff roles, verify they are not deactivated AND token is still active
                com.hms.Backend.login.model.User user = userRepository.findByUsername(username).orElse(null);
                if (user == null || !user.isEnabled()) {
                    log.warn("JWT rejected for {}: Account is disabled.", username);
                    filterChain.doFilter(request, response);
                    return;
                }
                if (!jwt.equals(user.getActiveJwtToken())) {
                    log.warn("JWT rejected for {}: Token does not match active session.", username);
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
