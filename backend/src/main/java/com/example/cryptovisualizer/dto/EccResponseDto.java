package com.example.cryptovisualizer.dto;

import java.util.List;

public record EccResponseDto(
        List<EccPointDto> curvePoints,
        List<EccStepUiDto> steps,
        EccPointDto result
) {}