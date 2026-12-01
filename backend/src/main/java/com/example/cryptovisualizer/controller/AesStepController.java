package com.example.cryptovisualizer.controller;

import com.example.cryptovisualizer.dto.AesStepDto;
import com.example.cryptovisualizer.dto.AesStepsResponse;
import com.example.cryptovisualizer.service.AesStepService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/aes")
@CrossOrigin(origins = "*")
public class AesStepController {

    private final AesStepService aesStepService;

    public AesStepController(AesStepService aesStepService) {
        this.aesStepService = aesStepService;
    }

    @PostMapping("/steps")
    public AesStepsResponse generateSteps(@RequestBody AesStepsRequest request) {
        return aesStepService.computeSteps(request.plaintext(), request.key());
    }
}
