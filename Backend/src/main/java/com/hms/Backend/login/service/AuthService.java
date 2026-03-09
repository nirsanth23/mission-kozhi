package com.hms.Backend.service;

import com.hms.Backend.dto.LoginRequest;
import com.hms.Backend.dto.LoginResponse;
import com.hms.Backend.model.User;
import com.hms.Backend.repository.UserRepository;
import com.hms.Backend.util.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;



    public LoginResponse login(LoginRequest request) {
        BCryptPasswordEncoder test = new BCryptPasswordEncoder();
        String fresh = test.encode("1234");
        var userOpt = userRepository.findByUsername(request.getUsername());

        User user = userOpt.orElseThrow(() -> new RuntimeException("Invalid username or password"));

        if (!user.isEnabled()) {
            throw new RuntimeException("Account is disabled");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid username or password");
        }

        String token = jwtUtil.generateToken(user.getUsername(), user.getRole());
        return new LoginResponse(token, user.getRole(), user.getUsername(), user.getFullName());
    }
}