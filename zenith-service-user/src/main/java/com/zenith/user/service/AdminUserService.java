package com.zenith.user.service;

import com.zenith.common.exception.BusinessException;
import com.zenith.common.result.ResultCode;
import com.zenith.user.dto.UserDTO;
import com.zenith.user.entity.User;
import com.zenith.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AdminUserService {

    private final UserRepository userRepository;

    public Page<UserDTO> listUsers(Pageable pageable, String keyword, String role) {
        String normalizedKeyword = normalizeText(keyword);
        String normalizedRole = normalizeRole(role);
        Long userId = parseUserId(normalizedKeyword);

        return userRepository.searchUsers(normalizedKeyword, userId, normalizedRole, pageable).map(this::toDTO);
    }

    @Transactional
    public UserDTO updateRole(Long userId, String newRole) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ResultCode.USER_NOT_FOUND));

        user.setRole(newRole);
        userRepository.save(user);
        return toDTO(user);
    }

    @Transactional
    public UserDTO updateUserInfo(Long userId, String username, String email) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(ResultCode.USER_NOT_FOUND));

        String normalizedUsername = normalizeText(username);
        String normalizedEmail = normalizeText(email);

        if (normalizedUsername == null || normalizedEmail == null) {
            throw new BusinessException(ResultCode.BAD_REQUEST, "Username and email are required");
        }

        if (userRepository.existsByUsernameAndIdNot(normalizedUsername, userId)) {
            throw new BusinessException(ResultCode.CONFLICT, "Username already exists");
        }
        if (userRepository.existsByEmailAndIdNot(normalizedEmail, userId)) {
            throw new BusinessException(ResultCode.CONFLICT, "Email already exists");
        }

        user.setUsername(normalizedUsername);
        user.setEmail(normalizedEmail);
        userRepository.save(user);
        return toDTO(user);
    }

    private UserDTO toDTO(User user) {
        return UserDTO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole())
                .createdAt(user.getCreatedAt())
                .build();
    }

    private String normalizeText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalizeRole(String role) {
        String normalized = normalizeText(role);
        if (normalized == null || "ALL".equalsIgnoreCase(normalized)) {
            return null;
        }
        return normalized.toUpperCase(Locale.ROOT);
    }

    private Long parseUserId(String keyword) {
        if (keyword == null) {
            return null;
        }
        try {
            return Long.parseLong(keyword);
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}
