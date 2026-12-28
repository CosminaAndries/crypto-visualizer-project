package com.example.cryptovisualizer.dto;
import java.util.List;

public record AesStepsResponse(
    String paddedInputHex,
    String keyHex,
    String ciphertextHex,
    int totalSteps,
    List<AesStepDto> steps
) {}
