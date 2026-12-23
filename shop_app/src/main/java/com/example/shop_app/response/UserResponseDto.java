package com.example.shop_app.response;


public class UserResponseDto {
    private Integer id;
    private String username;
    private com.example.shop_app.dto.branch.BranchResponseDto branch;

    // Getters and Setters

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public com.example.shop_app.dto.branch.BranchResponseDto getBranch() {
        return branch;
    }

    public void setBranch(com.example.shop_app.dto.branch.BranchResponseDto branch) {
        this.branch = branch;
    }
}

