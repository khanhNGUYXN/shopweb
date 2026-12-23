package com.example.shop_app.dto.auth;

import com.fasterxml.jackson.annotation.JsonAlias;

public class IntrospectRequest {
    @JsonAlias({"accessToken", "jwt"})
    private String token;

    public IntrospectRequest() {
    }

    public IntrospectRequest(String token) {
        this.token = token;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }
}
