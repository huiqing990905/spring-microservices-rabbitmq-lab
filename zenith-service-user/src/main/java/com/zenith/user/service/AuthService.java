package com.zenith.user.service;

import com.zenith.user.dto.AuthResponse;
import com.zenith.user.dto.LoginRequest;
import com.zenith.user.dto.RegisterRequest;
import com.zenith.user.entity.User;
import com.zenith.user.repository.UserRepository;
import com.zenith.user.util.JwtUtils;
import com.zenith.common.exception.BusinessException;
import com.zenith.common.result.ResultCode;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final JwtUtils jwtUtils;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    /** 注册 */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        // 检查用户名是否已存在
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BusinessException(ResultCode.USER_ALREADY_EXISTS);
        }
        // 检查邮箱是否已存在
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessException(ResultCode.CONFLICT, "Email already exists");
        }

        // 创建用户，密码用 BCrypt 加密
        User user = User.builder()
                .username(request.getUsername())
                .password(passwordEncoder.encode(request.getPassword()))
                .email(request.getEmail())
                .build();

        userRepository.save(user);
        
        // 生成 token 并返回
        String token = jwtUtils.generateToken(user.getId(), user.getUsername(), user.getRole());
        return AuthResponse.builder()
                .userId(user.getId())
                .username(user.getUsername())
                .role(user.getRole())
                .token(token)
                .build();
    }

    /** 登录 */
    public AuthResponse login(LoginRequest request) {
        // 根据用户名查找用户
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BusinessException(ResultCode.INVALID_CREDENTIALS));

        // 验证密码
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BusinessException(ResultCode.INVALID_CREDENTIALS);
        }

        // 生成 token 并返回
        String token = jwtUtils.generateToken(user.getId(), user.getUsername(), user.getRole());
        return AuthResponse.builder()
                .userId(user.getId())
                .username(user.getUsername())
                .role(user.getRole())
                .token(token)
                .build();
    }

    /** 根据 ID 查用户（给其他服务调用） */
    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ResultCode.USER_NOT_FOUND));
    }

    /** 修改密码 */
    @Transactional
    public void changePassword(Long userId, String currentPassword, String newPassword) {
        User user = getUserById(userId);
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new BusinessException(ResultCode.INVALID_CREDENTIALS, "Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    /** 修改邮箱 */
    @Transactional
    public void updateEmail(Long userId, String newEmail) {
        User user = getUserById(userId);
        if (userRepository.existsByEmail(newEmail) && !user.getEmail().equals(newEmail)) {
            throw new BusinessException(ResultCode.CONFLICT, "Email already in use");
        }
        user.setEmail(newEmail);
        userRepository.save(user);
    }
}
