package com.assetflow.dto;

import com.assetflow.entity.User;
import com.assetflow.enums.Role;

public record UserResponse(
        Long id,
        String name,
        String email,
        Role role
) {
    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }
}
