package com.example.cryptovisualizer.dto;

import java.math.BigInteger;

public record EccPointInputDto(
        BigInteger x,
        BigInteger y,
        boolean infinity
) {
    public static EccPointInputDto infinityPoint() {
        return new EccPointInputDto(null, null, true);
    }

    public static EccPointInputDto of(BigInteger x, BigInteger y) {
        return new EccPointInputDto(x, y, false);
    }
}
