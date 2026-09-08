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
     * Returns the <img src> value every branded email should use for the logo.
     *
     * This used to return the Base64 data: URI below. That renders in browser-based
     * dev mail catchers, which is why the logo looked fine on fake mail, but Gmail,
     * Outlook and effectively every real client strip data: URIs out of HTML mail --
     * so the logo vanished on real delivery. Every caller already attaches the image
     * as an inline MIME part via helper.addInline("logoImage", ...), so referencing
     * that CID is what actually renders. OtpService and MfaService hardcode the same
     * value already; this keeps the remaining templates consistent with them without
     * changing any of their .formatted() argument lists.
     */
    public static String getLogoDataUri() {
        return "cid:logoImage";
    }

    /**
     * Base64 data: URI for the logo. Kept for any context that renders HTML outside an
     * email MIME envelope (where there is no CID part to reference). Not used for mail.
     */
    public static String getLogoBase64DataUri() {
        return cachedDataUri != null ? cachedDataUri : "";
    }
}
