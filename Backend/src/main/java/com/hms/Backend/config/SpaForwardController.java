package com.hms.Backend.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaForwardController {

    // Forward pharmacist SPA navigation requests (HTML) to index.html so the frontend router can handle them.
    // Only match requests that accept HTML to avoid intercepting API/AJAX calls for JSON.
    @GetMapping(value = {"/pharmacist/**", "/pharmacist", "/pharmacist/*"}, produces = "text/html")
    public String forwardPharmacist() {
        return "forward:/index.html";
    }
}
