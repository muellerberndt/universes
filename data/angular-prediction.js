window.OPH_ANGULAR_PREDICTION = {
  "source": "https://www.quantumlab.nat.fau.de/english/basis/datas_Malus_law.txt",
  "method": "https://www.quantumlab.nat.fau.de/english/basis/index.html",
  "scanSHA256": "4f72435b1d7595462818fd47680706ee1a35033cb3a1377b63d0b80504f4497e",
  "rowNumbering": "One-based exposure order in the FAU horizontal scan. Angles are polarization settings in degrees. Rates are transmitted–herald coincidences per second.",
  "scan": {
    "rows": 357,
    "distinctAngles": 356
  },
  "calibrationBits": [
    1,
    -1
  ],
  "calibrationPairs": [
    {
      "first": {
        "row": 46,
        "degrees": 45,
        "hz": 8931
      },
      "second": {
        "row": 136,
        "degrees": 135,
        "hz": 8317
      },
      "forecastBrighterDegrees": 45
    },
    {
      "first": {
        "row": 47,
        "degrees": 46,
        "hz": 8561
      },
      "second": {
        "row": 137,
        "degrees": 136,
        "hz": 8613
      },
      "forecastBrighterDegrees": 136
    }
  ],
  "examples": [
    {
      "first": {
        "row": 31,
        "degrees": 30,
        "hz": 13105
      },
      "second": {
        "row": 121,
        "degrees": 120,
        "hz": 4058
      },
      "forecastBrighterDegrees": 30
    },
    {
      "first": {
        "row": 61,
        "degrees": 60,
        "hz": 4636
      },
      "second": {
        "row": 151,
        "degrees": 150,
        "hz": 12600
      },
      "forecastBrighterDegrees": 150
    },
    {
      "first": {
        "row": 151,
        "degrees": 150,
        "hz": 12600
      },
      "second": {
        "row": 242,
        "degrees": 240,
        "hz": 4491
      },
      "forecastBrighterDegrees": 150
    },
    {
      "first": {
        "row": 166,
        "degrees": 165,
        "hz": 15816
      },
      "second": {
        "row": 257,
        "degrees": 255,
        "hz": 1303
      },
      "forecastBrighterDegrees": 165
    },
    {
      "first": {
        "row": 167,
        "degrees": 165,
        "hz": 15966
      },
      "second": {
        "row": 257,
        "degrees": 255,
        "hz": 1303
      },
      "forecastBrighterDegrees": 165
    }
  ],
  "orderScore": {
    "pairs": 348,
    "agreements": 348,
    "wrong": [],
    "measuredTies": 0,
    "swappedAgreements": 0
  },
  "levels": [
    4,
    5,
    6,
    7,
    8,
    202
  ],
  "publication": {
    "calibrationHome": 3,
    "calibrationFirstSeen": 2,
    "forecastEvent": [
      0,
      3
    ],
    "exposureHome": 12,
    "exposureFirstSeen": 4,
    "forecastReceivedByBea": 4,
    "forecastSHA256": "de3a9d200c80cc2d6b9a1d66c3f58d25b19059d93f5d0a84f86f4a0c81c2206a",
    "heldRecordSHA256": "9722fcddf4a011790442e7c4dcfe09b1e9e69c1776b7c6cf8e135f6079ee3005"
  },
  "heldExposures": 353,
  "absoluteRateTest": {
    "eightCalibrationAnglesDegrees": [
      0,
      45,
      90,
      135,
      180,
      225,
      270,
      315
    ],
    "held": {
      "observations": 349,
      "withinHalfHz": 0,
      "rmsHz": 113.387385,
      "meanAbsoluteHz": 88.810719,
      "worst": {
        "ordinal": 344,
        "degrees": 342,
        "observedMinusForecastHz": 345.962216
      }
    },
    "bestPossibleMaximumErrorAll357Hz": [
      "245.651414284939",
      "245.651414284940"
    ],
    "duplicate165MinimumMaximumErrorHz": 75
  }
};
