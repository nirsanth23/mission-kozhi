package com.hms.Backend.util;

import org.springframework.core.io.ClassPathResource;
import org.springframework.util.StreamUtils;

import java.io.InputStream;
import java.util.Base64;

public class EmailLogoUtil {

    private static String cachedDataUri = null;

    static {
        try {
            ClassPathResource resource = new ClassPathResource("static/healing_nest_logo.png");
            if (resource.exists()) {
                try (InputStream inputStream = resource.getInputStream()) {
                    byte[] bytes = StreamUtils.copyToByteArray(inputStream);
                    String base64 = Base64.getEncoder().encodeToString(bytes);
                    cachedDataUri = "data:image/png;base64," + base64;
                }
            }
        } catch (Exception e) {
            System.err.println("Failed to load healing_nest_logo.png for base64 email embedding: " + e.getMessage());
        }
    }

    /**
     * Returns the Base64 Data URI for the Healing Nest Care logo.
     * If loading fails, falls back to the CID attachment reference.
     */
    public static String getLogoDataUri() {
        if (cachedDataUri != null && !cachedDataUri.isEmpty()) {
            return cachedDataUri;
        }
        return "cid:logoImage";
    }
}
