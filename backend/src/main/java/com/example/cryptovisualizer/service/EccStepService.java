package com.example.cryptovisualizer.service;

import com.example.cryptovisualizer.dto.*;
import org.springframework.stereotype.Service;

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

@Service
public class EccStepService {
    public EccResponseDto calculateForUi(EccRequestDto req) {
        BigInteger p = req.p();
        if (p == null || p.compareTo(BigInteger.TWO) <= 0 || !p.isProbablePrime(20)) {
            throw new IllegalArgumentException("p trebuie să fie un număr prim > 2.");
        }

        BigInteger a = mod(req.a() == null ? BigInteger.ZERO : req.a(), p);
        BigInteger b = mod(req.b() == null ? BigInteger.ZERO : req.b(), p);

        List<EccPointDto> curvePoints = computeCurvePoints(a, b, p);
        List<EccStepUiDto> steps = new ArrayList<>();

        EccPointDto pointP = normalizePoint(req.pointP(), p);
        EccPointDto pointQ = normalizePoint(req.pointQ(), p);
        String op = req.operation() == null ? "ADD" : req.operation().toUpperCase();

        EccPointDto result;

        switch (op) {
            case "DOUBLE" -> {
                StepCalc calc = addPointsWithDetails(pointP, pointP, a, p, true);
                result = calc.result();
                steps.add(new EccStepUiDto(
                        "Punctul inițial P",
                        "Se pornește de la P = (" + pointP.x() + ", " + pointP.y() + ") în GF(" + p + ").",
                        "R = 2 · P",
                        "Dublarea calculează tangenta la curbă în P și reflectă intersecția peste axa X."
                ));
                steps.add(new EccStepUiDto(
                        "Calculul pantei și al rezultatului",
                        calc.note(),
                        calc.formula(),
                        result.infinity()
                                ? "Tangenta este verticală, deci rezultatul este punctul la infinit (O)."
                                : "Noul punct este R = (" + result.x() + ", " + result.y() + ")."
                ));
            }
            case "MULTIPLY" -> {
                BigInteger scalar = req.scalar() == null ? BigInteger.ZERO : req.scalar().max(BigInteger.ZERO);
                EccPointDto acc = EccPointDto.infinityPoint();
                steps.add(new EccStepUiDto(
                        "Inițializare acumulator",
                        "Calculăm " + scalar + " · P pornind de la elementul neutru.",
                        "R = O",
                        "Punctul la infinit este identitatea aditivă pe curba eliptică."
                ));
                for (BigInteger i = BigInteger.ONE; i.compareTo(scalar) <= 0; i = i.add(BigInteger.ONE)) {
                    StepCalc calc = addPointsWithDetails(acc, pointP, a, p, false);
                    acc = calc.result();
                    steps.add(new EccStepUiDto(
                            "Pasul " + i + ": R + P",
                            calc.note(),
                            calc.formula(),
                            acc.infinity()
                                    ? "Acumulatorul devine O."
                                    : "Acumulatorul devine (" + acc.x() + ", " + acc.y() + ")."
                    ));
                }
                result = acc;
            }
            default -> {
                StepCalc calc = addPointsWithDetails(pointP, pointQ, a, p, false);
                result = calc.result();
                steps.add(new EccStepUiDto(
                        "Punctele P și Q",
                        "Se adună P = (" + pointP.x() + ", " + pointP.y() + ") cu Q = (" + pointQ.x() + ", " + pointQ.y() + ").",
                        "R = P + Q",
                        "Se determină secanta prin P și Q în aritmetică modulară."
                ));
                steps.add(new EccStepUiDto(
                        "Intersecția și reflexia",
                        calc.note(),
                        calc.formula(),
                        result.infinity()
                                ? "Punctele sunt opuse, deci rezultatul este O."
                                : "Rezultatul final este R = (" + result.x() + ", " + result.y() + ")."
                ));
            }
        }

        return new EccResponseDto(curvePoints, steps, result);
    }

    private record StepCalc(EccPointDto result, String formula, String note) {}

    private EccPointDto normalizePoint(EccPointDto pt, BigInteger p) {
        if (pt == null || pt.infinity() || pt.x() == null || pt.y() == null) {
            return EccPointDto.infinityPoint();
        }
        return EccPointDto.of(mod(pt.x(), p), mod(pt.y(), p));
    }

    private List<EccPointDto> computeCurvePoints(BigInteger a, BigInteger b, BigInteger p) {
        List<EccPointDto> points = new ArrayList<>();
        for (BigInteger x = BigInteger.ZERO; x.compareTo(p) < 0; x = x.add(BigInteger.ONE)) {
            BigInteger rhs = x.modPow(BigInteger.valueOf(3), p)
                    .add(a.multiply(x))
                    .add(b)
                    .mod(p);
            for (BigInteger y = BigInteger.ZERO; y.compareTo(p) < 0; y = y.add(BigInteger.ONE)) {
                if (y.modPow(BigInteger.TWO, p).equals(rhs)) {
                    points.add(EccPointDto.of(x, y));
                }
            }
        }
        return points;
    }

    private StepCalc addPointsWithDetails(
            EccPointDto p1,
            EccPointDto p2,
            BigInteger a,
            BigInteger p,
            boolean forceDouble
    ) {
        if (p1.infinity()) return new StepCalc(p2, "O + Q = Q", "P este la infinit.");
        if (p2.infinity()) return new StepCalc(p1, "P + O = P", "Q este la infinit.");

        BigInteger x1 = mod(p1.x(), p);
        BigInteger y1 = mod(p1.y(), p);
        BigInteger x2 = mod(p2.x(), p);
        BigInteger y2 = mod(p2.y(), p);

        if (x1.equals(x2) && y1.add(y2).mod(p).equals(BigInteger.ZERO)) {
            return new StepCalc(EccPointDto.infinityPoint(), "P + (-P) = O", "Puncte opuse.");
        }

        BigInteger lambda;
        String formula;
        String note;

        if (forceDouble || (x1.equals(x2) && y1.equals(y2))) {
            BigInteger num = x1.pow(2).multiply(BigInteger.valueOf(3)).add(a).mod(p);
            BigInteger den = y1.multiply(BigInteger.TWO).mod(p);
            if (!den.gcd(p).equals(BigInteger.ONE)) {
                return new StepCalc(EccPointDto.infinityPoint(), "2y ≡ 0 (mod p)", "Tangentă verticală.");
            }
            lambda = num.multiply(den.modInverse(p)).mod(p);
            formula = "λ = (3·" + x1 + "² + " + a + ") / (2·" + y1 + ") mod " + p + " = " + lambda;
            note = "Dublare de punct";
        } else {
            BigInteger num = y2.subtract(y1).mod(p);
            BigInteger den = x2.subtract(x1).mod(p);
            if (!den.gcd(p).equals(BigInteger.ONE)) {
                return new StepCalc(EccPointDto.infinityPoint(), "x₂ ≡ x₁ (mod p)", "Dreaptă verticală.");
            }
            lambda = num.multiply(den.modInverse(p)).mod(p);
            formula = "λ = (" + y2 + " - " + y1 + ") / (" + x2 + " - " + x1 + ") mod " + p + " = " + lambda;
            note = "Adunare de puncte";
        }

        BigInteger x3 = lambda.pow(2).subtract(x1).subtract(x2).mod(p);
        BigInteger y3 = lambda.multiply(x1.subtract(x3)).subtract(y1).mod(p);

        return new StepCalc(EccPointDto.of(x3, y3), formula, note);
    }

    private BigInteger mod(BigInteger val, BigInteger m) {
        return val.mod(m);
    }
}