package com.zenith.user.controller;

import com.zenith.user.dto.*;
import com.zenith.user.entity.User;
import com.zenith.user.service.AuthService;
import com.zenith.common.result.Result;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public Result<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return Result.success(authService.register(request));
    }

    @PostMapping("/login")
    public Result<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return Result.success(authService.login(request));
    }

    @GetMapping("/users/{id}")
    public Result<User> getUserById(@PathVariable Long id) {
        return Result.success(authService.getUserById(id));
    }

    @GetMapping("/me")
    public Result<User> getMe(@RequestHeader("X-User-Id") Long userId) {
        return Result.success(authService.getUserById(userId));
    }

    @PutMapping("/me/password")
    public Result<Void> changePassword(@RequestHeader("X-User-Id") Long userId,
                                       @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(userId, request.getCurrentPassword(), request.getNewPassword());
        return Result.success();
    }

    @PutMapping("/me/email")
    public Result<Void> updateEmail(@RequestHeader("X-User-Id") Long userId,
                                    @Valid @RequestBody UpdateEmailRequest request) {
        authService.updateEmail(userId, request.getEmail());
        return Result.success();
    }
}
