package com.hms.Backend.util;

import org.jsoup.Jsoup;
import org.jsoup.safety.Safelist;

public class HtmlSanitizerUtil {
    
    public static String sanitize(String htmlContent) {
        if (htmlContent == null) return null;
        
        // Use a customized basic safelist that removes images and links
        Safelist customSafelist = Safelist.basic()
                .removeTags("a", "img") // Strip links and images (no fake files/images allowed)
                .addTags("u", "span", "div", "h1", "h2", "h3", "h4", "h5", "h6") // add formatting we need
                .addAttributes("span", "style")
                .addAttributes("p", "style")
                .addAttributes("div", "style");

        return Jsoup.clean(htmlContent, customSafelist);
    }
}
