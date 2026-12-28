package com.example.cryptovisualizer.controller;

import com.example.cryptovisualizer.dto.EccPointDto;
import com.example.cryptovisualizer.dto.EccRequestDto;
import com.example.cryptovisualizer.dto.EccResponseDto;
import com.example.cryptovisualizer.service.EccStepService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ecc")

@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:3000" })
public class EccStepController {

    private final EccStepService eccService;

    public EccStepController(EccStepService eccService) {
        this.eccService = eccService;
    }

    @PostMapping
    public EccResponseDto calculate(@RequestBody EccRequestDto request) {
        return eccService.calculateForUi(request);
    }
    }
