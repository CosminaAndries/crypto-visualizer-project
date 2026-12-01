package com.example.cryptovisualizer.service;

import com.example.cryptovisualizer.dto.AesStepDto;
import com.example.cryptovisualizer.dto.AesStepsResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@Service
public class AesStepService {

    private static final int[] S_BOX = {
        0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
        0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
        0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
        0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
        0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
        0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
        0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
        0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
        0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
        0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
        0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
        0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
        0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
        0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
        0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
        0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16
    };

    private static final int[] RCON = {0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36};

    public AesStepsResponse computeSteps(String plaintext, String key) {
        byte[] keyBytes = (key == null ? "" : key).getBytes(StandardCharsets.UTF_8);
        byte[] ptBytes = (plaintext == null ? "" : plaintext).getBytes(StandardCharsets.UTF_8);

        if (keyBytes.length != 16) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cheia trebuie să aibă exact 16 bytes.");
        }
        if (ptBytes.length > 16) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Textul trebuie să aibă cel mult 16 bytes.");
        }

        int padLen = 16 - ptBytes.length;
        int[] padded = new int[16];
        StringBuilder paddedHex = new StringBuilder();
        StringBuilder keyHex = new StringBuilder();
        for (int i = 0; i < 16; i++) {
            padded[i] = (i < ptBytes.length) ? (ptBytes[i] & 0xFF) : padLen;
            paddedHex.append(String.format("%02x", padded[i]));
            keyHex.append(String.format("%02x", keyBytes[i] & 0xFF));
        }

        int[][] state = toMatrix(padded);
        List<int[][]> roundKeys = keyExpansion(keyBytes);
        List<AesStepDto> steps = new ArrayList<>();

        addStep(steps, 0, "Initial State",
            "Plaintext placed into the 4×4 state.",
            "Bytes are filled column by column (column-major order) with PKCS#7 padding.",
            "AES operates on a 128-bit block arranged as a 4×4 byte matrix.",
            null, state, null, buildInitialFormulas(state));

        int[][] prev = copyMatrix(state);
        state = addRoundKey(state, roundKeys.get(0));
        addStep(steps, 0, "AddRoundKey",
            "XOR state with Round Key 0.",
            "Each byte is XORed with the initial 128-bit round key.",
            "Starts the cipher by mixing the secret key into the state before round transformations.",
            prev, state, roundKeys.get(0), buildXorFormulas(prev, roundKeys.get(0), state));

        for (int r = 1; r <= 9; r++) {
            prev = copyMatrix(state);
            state = subBytes(state);
            addStep(steps, r, "SubBytes", "Round " + r + " · SubBytes",
                "Replace each byte using the 256-entry S-Box.",
                "Provides non-linearity (confusion) so input/output relationships are not linear.",
                prev, state, null, buildSubBytesFormulas(prev, state));

            prev = copyMatrix(state);
            state = shiftRows(state);
            addStep(steps, r, "ShiftRows", "Round " + r + " · ShiftRows",
                "Rotate row i left by i positions (row 0: 0, row 1: 1, row 2: 2, row 3: 3).",
                "Spreads bytes across columns so subsequent MixColumns mixes different byte origins.",
                prev, state, null, buildShiftRowsFormulas(prev, state));

            prev = copyMatrix(state);
            state = mixColumns(state);
            addStep(steps, r, "MixColumns", "Round " + r + " · MixColumns",
                "Multiply each column in GF(2⁸) by the fixed AES MDS matrix.",
                "Provides diffusion: one input byte influences all 4 output bytes in a column.",
                prev, state, null, buildMixColumnsFormulas(prev, state));

            prev = copyMatrix(state);
            state = addRoundKey(state, roundKeys.get(r));
            addStep(steps, r, "AddRoundKey", "Round " + r + " · AddRoundKey",
                "XOR state with Round Key " + r + ".",
                "Injects round-specific key material derived via key expansion.",
                prev, state, roundKeys.get(r), buildXorFormulas(prev, roundKeys.get(r), state));
        }

        prev = copyMatrix(state);
        state = subBytes(state);
        addStep(steps, 10, "SubBytes", "Final Round · SubBytes",
            "Substitute each byte via the S-Box.",
            "Final non-linear substitution pass.",
            prev, state, null, buildSubBytesFormulas(prev, state));

        prev = copyMatrix(state);
        state = shiftRows(state);
        addStep(steps, 10, "ShiftRows", "Final Round · ShiftRows",
            "Shift rows 1, 2, and 3 cyclically left.",
            "MixColumns is intentionally omitted in the final round.",
            prev, state, null, buildShiftRowsFormulas(prev, state));

        prev = copyMatrix(state);
        state = addRoundKey(state, roundKeys.get(10));
        addStep(steps, 10, "AddRoundKey", "Final Round · AddRoundKey",
            "XOR with Round Key 10 to produce the final ciphertext block.",
            "Completes AES-128 after 10 total rounds.",
            prev, state, roundKeys.get(10), buildXorFormulas(prev, roundKeys.get(10), state));

        return new AesStepsResponse(
            paddedHex.toString(),
            keyHex.toString(),
            matrixToHexString(state),
            steps.size(),
            steps
        );
    }

    private void addStep(List<AesStepDto> steps, int round, String op, String title,
                         String note, String why, int[][] prev, int[][] curr, int[][] rk,
                         List<List<String>> formulas) {
        steps.add(new AesStepDto(
            steps.size() + 1,
            round,
            op,
            title,
            note,
            why,
            toHexMatrix(curr),
            rk != null ? toHexMatrix(rk) : null,
            prev != null ? changedCells(prev, curr) : List.of(),
            formulas
        ));
    }

    private List<List<String>> buildInitialFormulas(int[][] state) {
        List<List<String>> out = new ArrayList<>(4);
        for (int r = 0; r < 4; r++) {
            List<String> row = new ArrayList<>(4);
            for (int c = 0; c < 4; c++) {
                int idx = r + 4 * c;
                row.add(String.format("byte[%d] -> state[%d][%d] = 0x%02x", idx, r, c, state[r][c] & 0xFF));
            }
            out.add(row);
        }
        return out;
    }

    private List<List<String>> buildXorFormulas(int[][] prev, int[][] rk, int[][] curr) {
        List<List<String>> out = new ArrayList<>(4);
        for (int r = 0; r < 4; r++) {
            List<String> row = new ArrayList<>(4);
            for (int c = 0; c < 4; c++) {
                row.add(String.format("0x%02x ^ 0x%02x = 0x%02x", prev[r][c] & 0xFF, rk[r][c] & 0xFF, curr[r][c] & 0xFF));
            }
            out.add(row);
        }
        return out;
    }

    private List<List<String>> buildSubBytesFormulas(int[][] prev, int[][] curr) {
        List<List<String>> out = new ArrayList<>(4);
        for (int r = 0; r < 4; r++) {
            List<String> row = new ArrayList<>(4);
            for (int c = 0; c < 4; c++) {
                row.add(String.format("S-Box[0x%02x] = 0x%02x", prev[r][c] & 0xFF, curr[r][c] & 0xFF));
            }
            out.add(row);
        }
        return out;
    }

    private List<List<String>> buildShiftRowsFormulas(int[][] prev, int[][] curr) {
        List<List<String>> out = new ArrayList<>(4);
        for (int r = 0; r < 4; r++) {
            List<String> row = new ArrayList<>(4);
            for (int c = 0; c < 4; c++) {
                int srcCol = (c + r) % 4;
                row.add(String.format("row %d: prev[%d][%d] (0x%02x) -> 0x%02x", r, r, srcCol, prev[r][srcCol] & 0xFF, curr[r][c] & 0xFF));
            }
            out.add(row);
        }
        return out;
    }

    private List<List<String>> buildMixColumnsFormulas(int[][] prev, int[][] curr) {
        List<List<String>> out = new ArrayList<>(4);
        for (int r = 0; r < 4; r++) {
            List<String> row = new ArrayList<>(4);
            for (int c = 0; c < 4; c++) {
                int s0 = prev[0][c] & 0xFF, s1 = prev[1][c] & 0xFF, s2 = prev[2][c] & 0xFF, s3 = prev[3][c] & 0xFF;
                if (r == 0) {
                    row.add(String.format("2·%02x ^ 3·%02x ^ %02x ^ %02x = %02x", s0, s1, s2, s3, curr[r][c] & 0xFF));
                } else if (r == 1) {
                    row.add(String.format("%02x ^ 2·%02x ^ 3·%02x ^ %02x = %02x", s0, s1, s2, s3, curr[r][c] & 0xFF));
                } else if (r == 2) {
                    row.add(String.format("%02x ^ %02x ^ 2·%02x ^ 3·%02x = %02x", s0, s1, s2, s3, curr[r][c] & 0xFF));
                } else {
                    row.add(String.format("3·%02x ^ %02x ^ %02x ^ 2·%02x = %02x", s0, s1, s2, s3, curr[r][c] & 0xFF));
                }
            }
            out.add(row);
        }
        return out;
    }

    private int[][] toMatrix(int[] bytes) {
        int[][] m = new int[4][4];
        for (int r = 0; r < 4; r++) {
            for (int c = 0; c < 4; c++) {
                m[r][c] = bytes[r + 4 * c];
            }
        }
        return m;
    }

    private int[][] copyMatrix(int[][] m) {
        int[][] copy = new int[4][4];
        for (int r = 0; r < 4; r++) System.arraycopy(m[r], 0, copy[r], 0, 4);
        return copy;
    }

    private List<List<String>> toHexMatrix(int[][] m) {
        List<List<String>> out = new ArrayList<>(4);
        for (int r = 0; r < 4; r++) {
            List<String> row = new ArrayList<>(4);
            for (int c = 0; c < 4; c++) row.add(String.format("%02x", m[r][c] & 0xFF));
            out.add(row);
        }
        return out;
    }

    private String matrixToHexString(int[][] m) {
        StringBuilder sb = new StringBuilder();
        for (int c = 0; c < 4; c++) {
            for (int r = 0; r < 4; r++) {
                sb.append(String.format("%02x", m[r][c] & 0xFF));
            }
        }
        return sb.toString();
    }

    private List<List<Integer>> changedCells(int[][] prev, int[][] curr) {
        List<List<Integer>> diff = new ArrayList<>();
        for (int r = 0; r < 4; r++) {
            for (int c = 0; c < 4; c++) {
                if (prev[r][c] != curr[r][c]) diff.add(List.of(r, c));
            }
        }
        return diff;
    }

    private List<int[][]> keyExpansion(byte[] key) {
        int[][] w = new int[44][4];
        for (int i = 0; i < 4; i++) {
            for (int j = 0; j < 4; j++) w[i][j] = key[4 * i + j] & 0xFF;
        }
        for (int i = 4; i < 44; i++) {
            int[] temp = w[i - 1].clone();
            if (i % 4 == 0) {
                int first = temp[0];
                temp[0] = S_BOX[temp[1]];
                temp[1] = S_BOX[temp[2]];
                temp[2] = S_BOX[temp[3]];
                temp[3] = S_BOX[first];
                temp[0] ^= RCON[(i / 4) - 1];
            }
            for (int j = 0; j < 4; j++) w[i][j] = w[i - 4][j] ^ temp[j];
        }
        List<int[][]> rks = new ArrayList<>(11);
        for (int r = 0; r < 11; r++) {
            int[][] rk = new int[4][4];
            for (int row = 0; row < 4; row++) {
                for (int c = 0; c < 4; c++) rk[row][c] = w[4 * r + c][row];
            }
            rks.add(rk);
        }
        return rks;
    }

    private int[][] addRoundKey(int[][] s, int[][] rk) {
        int[][] out = new int[4][4];
        for (int r = 0; r < 4; r++) {
            for (int c = 0; c < 4; c++) out[r][c] = s[r][c] ^ rk[r][c];
        }
        return out;
    }

    private int[][] subBytes(int[][] s) {
        int[][] out = new int[4][4];
        for (int r = 0; r < 4; r++) {
            for (int c = 0; c < 4; c++) out[r][c] = S_BOX[s[r][c] & 0xFF];
        }
        return out;
    }

    private int[][] shiftRows(int[][] s) {
        int[][] out = new int[4][4];
        for (int r = 0; r < 4; r++) {
            for (int c = 0; c < 4; c++) out[r][c] = s[r][(c + r) % 4];
        }
        return out;
    }

    private int[][] mixColumns(int[][] s) {
        int[][] out = new int[4][4];
        for (int c = 0; c < 4; c++) {
            int s0 = s[0][c], s1 = s[1][c], s2 = s[2][c], s3 = s[3][c];
            out[0][c] = gmul(2, s0) ^ gmul(3, s1) ^ s2 ^ s3;
            out[1][c] = s0 ^ gmul(2, s1) ^ gmul(3, s2) ^ s3;
            out[2][c] = s0 ^ s1 ^ gmul(2, s2) ^ gmul(3, s3);
            out[3][c] = gmul(3, s0) ^ s1 ^ s2 ^ gmul(2, s3);
        }
        return out;
    }

    private int gmul(int a, int b) {
        int p = 0;
        for (int i = 0; i < 8; i++) {
            if ((b & 1) != 0) p ^= a;
            boolean hi = (a & 0x80) != 0;
            a = (a << 1) & 0xFF;
            if (hi) a ^= 0x1B;
            b >>= 1;
        }
        return p;
    }
}
