package com.zenith.user.controller;

import com.zenith.common.result.Result;
import com.zenith.user.dto.AdminUpdateUserRequest;
import com.zenith.user.dto.UpdateRoleRequest;
import com.zenith.user.dto.UserDTO;
import com.zenith.user.service.AdminUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final AdminUserService adminUserService;

    @GetMapping
    public Result<Page<UserDTO>> listUsers(Pageable pageable,
                                           @RequestParam(required = false) String keyword,
                                           @RequestParam(required = false) String role) {
        return Result.success(adminUserService.listUsers(pageable, keyword, role));
    }

    @PutMapping("/{id}/role")
    public Result<UserDTO> updateRole(@PathVariable Long id,
                                      @Valid @RequestBody UpdateRoleRequest request) {
        return Result.success(adminUserService.updateRole(id, request.getRole()));
    }

    @PutMapping("/{id}")
    public Result<UserDTO> updateUser(@PathVariable Long id,
                                      @Valid @RequestBody AdminUpdateUserRequest request) {
        return Result.success(adminUserService.updateUserInfo(id, request.getUsername(), request.getEmail()));
    }
}
