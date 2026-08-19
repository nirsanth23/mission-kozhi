package com.hms.Backend.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaForwardController {

    // Forward SPA navigation requests (HTML) to index.html so the React router can handle them.
    // Without this, a refresh or a pasted deep link such as /admin/dashboard never reaches the
    // frontend router and fails server-side.
    //
    // Prefixes are listed explicitly rather than using a catch-all: a catch-all would also match
    // /api/** and return the HTML shell where callers expect JSON. The "produces" guard is a second
    // line of defence, limiting these mappings to requests that actually accept HTML.
    @GetMapping(value = {
            // Auth / entry points
            "/login", "/forgot-password", "/reset-password", "/first-login-setup",
            // Role portals
            "/lab", "/lab/**",
            "/admin", "/admin/**",
            "/nurse", "/nurse/**",
            "/doctor", "/doctor/**",
            "/receptionist", "/receptionist/**",
            "/pharmacist", "/pharmacist/**",
            "/patient", "/patient/**",
            // Pharmacist module top-level routes
            "/inventory", "/inventory/**",
            "/medicine-groups", "/medicine-groups/**",
            "/medicines", "/medicines/**",
            "/notifications", "/notifications/**",
            "/prescription", "/prescription/**",
            "/prescriptions", "/prescriptions/**",
            "/report-details", "/report-details/**",
            "/settings", "/settings/**",
            "/transactions", "/transactions/**"
    }, produces = "text/html")
    public String forwardSpaRoutes() {
        return "forward:/index.html";
    }
}
