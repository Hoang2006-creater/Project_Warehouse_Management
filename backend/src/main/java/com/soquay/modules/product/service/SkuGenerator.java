package com.soquay.modules.product.service;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.text.Normalizer;
import java.util.Locale;

/**
 * Generates collision-resistant per-store SKUs using normalized name prefix + cryptographic
 * random alphanumeric suffix (NEVER relies on COUNT(*) which collides under concurrency or soft-deletes).
 */
@Component
public class SkuGenerator {

    private static final String ALPHANUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    public String generate(String productName) {
        String prefix = buildPrefix(productName);
        StringBuilder suffix = new StringBuilder(6);
        for (int i = 0; i < 6; i++) {
            suffix.append(ALPHANUM.charAt(RANDOM.nextInt(ALPHANUM.length())));
        }
        return prefix + "-" + suffix;
    }

    private String buildPrefix(String name) {
        if (name == null || name.isBlank()) {
            return "SP";
        }
        String decomposed = Normalizer.normalize(name.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9\\s]", " ")
                .trim();

        if (decomposed.isEmpty()) {
            return "SP";
        }

        String[] words = decomposed.split("\\s+");
        StringBuilder initials = new StringBuilder();
        for (String w : words) {
            if (!w.isEmpty() && initials.length() < 4) {
                initials.append(w.charAt(0));
            }
        }
        String result = initials.toString();
        if (result.length() < 2) {
            String compact = decomposed.replaceAll("\\s+", "");
            result = compact.length() >= 3 ? compact.substring(0, 3) : "SP";
        }
        return result;
    }
}
