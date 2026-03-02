package com.zenith.user.service;

import com.zenith.common.exception.BusinessException;
import com.zenith.common.result.ResultCode;
import com.zenith.user.dto.AddressRequest;
import com.zenith.user.entity.Address;
import com.zenith.user.repository.AddressRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AddressService {

    private final AddressRepository addressRepository;

    private static final int MAX_ADDRESSES = 10;

    public List<Address> listByUser(Long userId) {
        return addressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId);
    }

    @Transactional
    public Address create(Long userId, AddressRequest request) {
        if (addressRepository.countByUserId(userId) >= MAX_ADDRESSES) {
            throw new BusinessException(ResultCode.BAD_REQUEST, "Maximum " + MAX_ADDRESSES + " addresses allowed");
        }

        if (Boolean.TRUE.equals(request.getIsDefault())) {
            clearDefaultAddress(userId);
        }

        Address address = Address.builder()
                .userId(userId)
                .name(request.getName())
                .phone(request.getPhone())
                .street(request.getStreet())
                .city(request.getCity())
                .state(request.getState())
                .zipCode(request.getZipCode())
                .country(request.getCountry())
                .isDefault(request.getIsDefault())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .build();

        return addressRepository.save(address);
    }

    @Transactional
    public Address update(Long userId, Long addressId, AddressRequest request) {
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new BusinessException(ResultCode.NOT_FOUND));

        if (Boolean.TRUE.equals(request.getIsDefault()) && !Boolean.TRUE.equals(address.getIsDefault())) {
            clearDefaultAddress(userId);
        }

        address.setName(request.getName());
        address.setPhone(request.getPhone());
        address.setStreet(request.getStreet());
        address.setCity(request.getCity());
        address.setState(request.getState());
        address.setZipCode(request.getZipCode());
        address.setCountry(request.getCountry());
        address.setIsDefault(request.getIsDefault());
        address.setLatitude(request.getLatitude());
        address.setLongitude(request.getLongitude());

        return addressRepository.save(address);
    }

    @Transactional
    public void delete(Long userId, Long addressId) {
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new BusinessException(ResultCode.NOT_FOUND));
        addressRepository.delete(address);
    }

    @Transactional
    public Address setDefault(Long userId, Long addressId) {
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new BusinessException(ResultCode.NOT_FOUND));
        clearDefaultAddress(userId);
        address.setIsDefault(true);
        return addressRepository.save(address);
    }

    private void clearDefaultAddress(Long userId) {
        addressRepository.findByUserIdAndIsDefaultTrue(userId).ifPresent(a -> {
            a.setIsDefault(false);
            addressRepository.save(a);
        });
    }
}
