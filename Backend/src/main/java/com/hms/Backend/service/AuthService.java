package com.hms.service;

import com.hms.dto.LoginRequest;
import com.hms.dto.LoginResponse;
import com.hms.model.User;
import com.hms.repository.UserRepository;
import com.hms.util.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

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