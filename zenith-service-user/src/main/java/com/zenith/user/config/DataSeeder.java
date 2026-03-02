package com.zenith.user.config;

import com.zenith.user.entity.User;
import com.zenith.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Override
    public void run(String... args) {
        if (!userRepository.existsByUsername("admin")) {
            User admin = User.builder()
                    .username("admin")
                    .password(passwordEncoder.encode("admin123"))
                    .email("admin@zenith.com")
                    .role("ADMIN")
                    .build();
            userRepository.save(admin);
            log.info(">>> [SEED] Created default admin account: admin / admin123");
        } else {
            log.info(">>> [SEED] Admin account already exists, skipping");
        }
    }
}
