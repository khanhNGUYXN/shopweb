package com.example.shop_app.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class AddressValidatorTest {

    @Test
    void testValidateShippingAddress_ValidDetailedAddress_Passes() {
        assertDoesNotThrow(() -> AddressValidator.validateShippingAddress("Số 12 Chùa Bộc, Phường Quang Trung, Quận Đống Đa, Hà Nội"));
        assertDoesNotThrow(() -> AddressValidator.validateShippingAddress("123 Nguyễn Trãi, Phường 2, Quận 5, TP. Hồ Chí Minh"));
        assertDoesNotThrow(() -> AddressValidator.validateShippingAddress("Tòa nhà Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh"));
    }

    @Test
    void testValidateShippingAddress_GenericSingleCity_Fails() {
        IllegalArgumentException ex1 = assertThrows(IllegalArgumentException.class,
                () -> AddressValidator.validateShippingAddress("Hà Nội"));
        assertTrue(ex1.getMessage().contains("quá chung chung"));

        IllegalArgumentException ex2 = assertThrows(IllegalArgumentException.class,
                () -> AddressValidator.validateShippingAddress("TP HCM"));
        assertTrue(ex2.getMessage().contains("quá chung chung"));

        IllegalArgumentException ex3 = assertThrows(IllegalArgumentException.class,
                () -> AddressValidator.validateShippingAddress("Đà Nẵng"));
        assertTrue(ex3.getMessage().contains("quá chung chung"));
    }

    @Test
    void testValidateShippingAddress_TooShort_Fails() {
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> AddressValidator.validateShippingAddress("HN"));
        assertTrue(ex.getMessage().contains("quá chung chung") || ex.getMessage().contains("quá ngắn"));
    }

    @Test
    void testValidateShippingAddress_CityPrefixOnly_Fails() {
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> AddressValidator.validateShippingAddress("Thành phố Hà Nội"));
        assertTrue(ex.getMessage().contains("quá chung chung") || ex.getMessage().contains("chỉ có tên"));
    }

    @Test
    void testValidateShippingAddress_EmptyOrNull_Fails() {
        assertThrows(IllegalArgumentException.class, () -> AddressValidator.validateShippingAddress(""));
        assertThrows(IllegalArgumentException.class, () -> AddressValidator.validateShippingAddress(null));
    }
}
