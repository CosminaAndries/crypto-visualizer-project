package com.example.cryptovisualizer.dto;

import java.util.List;

public record AesStepDto(
    int step,
    int round,
    String operation,
    String title,
    String note,
    String why,
    List<List<String>> matrix,
    List<List<String>> roundKey,
    List<List<Integer>> changed,
    List<List<String>> formulas
) {}
