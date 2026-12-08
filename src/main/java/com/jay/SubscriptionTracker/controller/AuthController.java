package com.jay.SubscriptionTracker.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.jay.SubscriptionTracker.dto.LoginRequest;
import com.jay.SubscriptionTracker.dto.LoginResponse;
import com.jay.SubscriptionTracker.model.User;
import com.jay.SubscriptionTracker.service.UserService;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

    @Autowired
    private UserService userService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> loginUser(
            @Valid @RequestBody LoginRequest request) {

        try {
            User user = userService.loginUser(
                    request.getEmail(),
                    request.getPassword()
            );

            LoginResponse response = new LoginResponse(
                    user.getUserId(),
                    user.getName(),
                    user.getEmail(),
                    "Login successful"
            );

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity.status(401).build();
        }
    }
}