package com.zenith.user.controller;

import com.zenith.common.result.Result;
import com.zenith.user.dto.AddressRequest;
import com.zenith.user.entity.Address;
import com.zenith.user.service.AddressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auth/addresses")
@RequiredArgsConstructor
public class AddressController {

    private final AddressService addressService;

    @GetMapping
    public Result<List<Address>> list(@RequestHeader("X-User-Id") Long userId) {
        return Result.success(addressService.listByUser(userId));
    }

    @PostMapping
    public Result<Address> create(@RequestHeader("X-User-Id") Long userId,
                                  @Valid @RequestBody AddressRequest request) {
        return Result.success(addressService.create(userId, request));
    }

    @PutMapping("/{id}")
    public Result<Address> update(@RequestHeader("X-User-Id") Long userId,
                                  @PathVariable Long id,
                                  @Valid @RequestBody AddressRequest request) {
        return Result.success(addressService.update(userId, id, request));
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@RequestHeader("X-User-Id") Long userId,
                               @PathVariable Long id) {
        addressService.delete(userId, id);
        return Result.success();
    }

    @PutMapping("/{id}/default")
    public Result<Address> setDefault(@RequestHeader("X-User-Id") Long userId,
                                      @PathVariable Long id) {
        return Result.success(addressService.setDefault(userId, id));
    }
}
