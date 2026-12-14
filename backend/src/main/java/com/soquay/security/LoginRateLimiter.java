package com.soquay.security;

import com.soquay.config.AppProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
public class LoginRateLimiter {

    private final AppProperties appProperties;
    private final ConcurrentHashMap<String, Deque<Instant>> attemptsByKey = new ConcurrentHashMap<>();

    public boolean isBlocked(String key) {
        Deque<Instant> timestamps = attemptsByKey.get(key);
        if (timestamps == null) {
            return false;
        }
        synchronized (timestamps) {
            evictExpired(timestamps, Instant.now());
            return timestamps.size() >= appProperties.getRateLimit().getLoginMaxAttempts();
        }
    }

    public void recordFailure(String key) {
        Instant now = Instant.now();
        Deque<Instant> timestamps = attemptsByKey.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            evictExpired(timestamps, now);
            timestamps.addLast(now);
        }
    }

    public void reset(String key) {
        attemptsByKey.remove(key);
    }

    public void clearAll() {
        attemptsByKey.clear();
    }

    private void evictExpired(Deque<Instant> timestamps, Instant now) {
        Instant cutoff = now.minus(Duration.ofMinutes(appProperties.getRateLimit().getLoginWindowMinutes()));
        while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
            timestamps.pollFirst();
        }
    }
}
