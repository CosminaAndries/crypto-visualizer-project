package com.example.cryptovisualizer.controller;


import com.example.cryptovisualizer.dto.AesStepsResponse;
import com.example.cryptovisualizer.dto.AesStepsRequest;
import com.example.cryptovisualizer.service.AesStepService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/aes")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:3000" })
public class AesStepController {

    private final AesStepService aesStepService;

    public AesStepController(AesStepService aesStepService) {
        this.aesStepService = aesStepService;
    }

    @PostMapping("/steps")
    public ResponseEntity<AesStepsResponse> computeSteps(@RequestBody AesStepsRequest request) {
        AesStepsResponse response = aesStepService.computeSteps(request.plaintext(), request.key());
        return ResponseEntity.ok(response);
    }
}