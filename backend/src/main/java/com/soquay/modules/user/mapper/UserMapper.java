package com.soquay.modules.user.mapper;

import com.soquay.modules.user.dto.UserResponse;
import com.soquay.modules.user.entity.User;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface UserMapper {

    UserResponse toResponse(User user);
}
