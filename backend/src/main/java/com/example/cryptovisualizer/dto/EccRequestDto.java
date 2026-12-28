package com.example.cryptovisualizer.dto;

import java.math.BigInteger;

public record EccRequestDto(
        BigInteger a,
        BigInteger b,
        BigInteger p,
        EccPointDto pointP,
        EccPointDto pointQ,
        String operation,
        BigInteger scalar
) {}