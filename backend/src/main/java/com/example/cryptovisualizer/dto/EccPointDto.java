package com.example.cryptovisualizer.dto;

import java.math.BigInteger;

public record EccPointDto(
        BigInteger x,
        BigInteger y,
        boolean infinity
) {
    public static EccPointDto infinityPoint() {
        return new EccPointDto(null, null, true);
    }

    public static EccPointDto of(BigInteger x, BigInteger y) {
        return new EccPointDto(x, y, false);
    }
}